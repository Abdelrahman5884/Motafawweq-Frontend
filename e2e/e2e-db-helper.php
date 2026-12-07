<?php

declare(strict_types=1);

/**
 * Isolated Playwright E2E Fixture Provisioner & Cleaner.
 * Only creates/deletes `@motafawweq.test` accounts and their linked E2E records.
 * Never touches real user accounts.
 */

$backendDir = realpath(__DIR__ . '/../../Motafawweq-backend');
if (!$backendDir || !file_exists($backendDir . '/vendor/autoload.php')) {
    fwrite(STDERR, "Backend directory not found.\n");
    exit(1);
}

require $backendDir . '/vendor/autoload.php';
$app = require $backendDir . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Enums\BillingPeriod;
use App\Enums\CenterPlanTier;
use App\Enums\StudentPlanTier;
use App\Enums\TeacherPlanTier;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\CenterSubscription;
use App\Models\Course;
use App\Models\StudentSubscription;
use App\Models\StudyGroup;
use App\Models\TeacherSubscription;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

$action = $argv[1] ?? 'setup';
$password = 'E2eTest@2026!';

$cleanup = static function (): void {
    $e2eUsers = User::query()
        ->where('email', 'like', '%@motafawweq.test')
        ->orWhereIn('phone', ['01099990001', '01099990002', '01099990003', '01099990004', '01099990005'])
        ->get();
    if ($e2eUsers->isEmpty()) {
        return;
    }

    $ids = $e2eUsers->pluck('id')->all();

    DB::transaction(function () use ($ids): void {
        // Delete child/owned records safely across tables
        if (DB::getSchemaBuilder()->hasTable('parent_student')) {
            DB::table('parent_student')->whereIn('parent_id', $ids)->orWhereIn('student_id', $ids)->delete();
        }
        if (DB::getSchemaBuilder()->hasTable('course_enrollments')) {
            DB::table('course_enrollments')->whereIn('student_id', $ids)->delete();
        }
        if (DB::getSchemaBuilder()->hasTable('group_enrollments')) {
            DB::table('group_enrollments')->whereIn('student_id', $ids)->delete();
        }
        if (DB::getSchemaBuilder()->hasTable('study_group_enrollments')) {
            DB::table('study_group_enrollments')->whereIn('student_id', $ids)->delete();
        }

        // Remove courses/groups owned by E2E teachers/centers
        Course::query()->whereIn('teacher_id', $ids)->delete();
        StudyGroup::query()->whereIn('teacher_id', $ids)->delete();

        StudentSubscription::query()->whereIn('student_id', $ids)->delete();
        TeacherSubscription::query()->whereIn('teacher_id', $ids)->delete();
        CenterSubscription::query()->whereIn('center_id', $ids)->delete();

        DB::table('personal_access_tokens')
            ->where('tokenable_type', User::class)
            ->whereIn('tokenable_id', $ids)
            ->delete();

        User::query()->whereIn('id', $ids)->delete();
    });
};

if ($action === 'teardown') {
    $cleanup();
    echo json_encode(['status' => 'cleaned']);
    exit(0);
}

// Always start from a clean slate
$cleanup();

$result = [];

User::unguarded(function () use ($password, &$result): void {
    $specs = [
        'student' => [
            'name' => 'طالب اختبار E2E',
            'email' => 'e2e.student@motafawweq.test',
            'phone' => '01099990001',
            'role' => UserRole::STUDENT->value,
            'student_code' => 'E2E-STD-99',
        ],
        'teacher' => [
            'name' => 'د. معلم اختبار E2E',
            'email' => 'e2e.teacher@motafawweq.test',
            'phone' => '01099990002',
            'role' => UserRole::TEACHER->value,
        ],
        'center' => [
            'name' => 'سنتر اختبار E2E',
            'email' => 'e2e.center@motafawweq.test',
            'phone' => '01099990003',
            'role' => UserRole::CENTER->value,
        ],
        'parent' => [
            'name' => 'ولي أمر اختبار E2E',
            'email' => 'e2e.parent@motafawweq.test',
            'phone' => '01099990004',
            'role' => UserRole::PARENT->value,
        ],
        'admin' => [
            'name' => 'مشرف اختبار E2E',
            'email' => 'e2e.admin@motafawweq.test',
            'phone' => '01099990005',
            'role' => UserRole::ADMIN->value,
        ],
    ];

    $models = [];
    foreach ($specs as $key => $spec) {
        $user = User::query()->create([
            'name' => $spec['name'],
            'email' => $spec['email'],
            'phone' => $spec['phone'],
            'password' => $password,
            'role' => $spec['role'],
            'student_code' => $spec['student_code'] ?? null,
            'status' => UserStatus::ACTIVE->value,
            'email_verified_at' => now(),
            'password_changed_at' => now(),
        ]);
        $models[$key] = $user;
        $result[$key] = [
            'id' => $user->id,
            'email' => $user->email,
            'password' => $password,
            'role' => $key,
            'student_code' => $user->student_code,
        ];
    }

    // Link Parent -> Student
    $models['parent']->children()->syncWithoutDetaching([$models['student']->id]);

    // Active Pro subscription for Student
    StudentSubscription::query()->create([
        'uuid' => (string) Str::uuid(),
        'student_id' => $models['student']->id,
        'plan_tier' => StudentPlanTier::PRO->value,
        'plan_name_ar' => 'باقة الطالب برو (Pro)',
        'plan_name_en' => 'Student Pro Plan',
        'billing_period' => BillingPeriod::MONTHLY->value,
        'amount_egp' => 0,
        'base_amount_egp' => 0,
        'discount_amount_egp' => 0,
        'payment_method' => 'instapay',
        'is_free_promo' => true,
        'starts_at' => now()->subDay(),
        'renews_at' => now()->addDays(30),
        'status' => 'active',
        'reviewed_at' => now(),
    ]);

    // Active Pro subscription for Teacher
    TeacherSubscription::query()->create([
        'teacher_id' => $models['teacher']->id,
        'plan_tier' => TeacherPlanTier::PRO->value,
        'plan_name_ar' => 'باقة المعلم برو (Pro)',
        'plan_name_en' => 'Teacher Pro Plan',
        'billing_period' => BillingPeriod::MONTHLY->value,
        'amount_egp' => 0,
        'base_amount_egp' => 0,
        'discount_amount_egp' => 0,
        'payment_method' => 'instapay',
        'is_free_promo' => true,
        'starts_at' => now()->subDay(),
        'renews_at' => now()->addDays(30),
        'status' => 'active',
        'reviewed_at' => now(),
    ]);

    // Active Pro subscription for Center
    CenterSubscription::query()->create([
        'center_id' => $models['center']->id,
        'plan_tier' => CenterPlanTier::PRO->value,
        'plan_name_ar' => 'باقة السنتر برو (Pro)',
        'plan_name_en' => 'Center Pro Plan',
        'billing_period' => BillingPeriod::MONTHLY->value,
        'amount_egp' => 0,
        'base_amount_egp' => 0,
        'discount_amount_egp' => 0,
        'payment_method' => 'instapay',
        'is_free_promo' => true,
        'starts_at' => now()->subDay(),
        'renews_at' => now()->addDays(30),
        'status' => 'active',
        'reviewed_at' => now(),
    ]);
});

echo json_encode($result, JSON_UNESCAPED_UNICODE);
