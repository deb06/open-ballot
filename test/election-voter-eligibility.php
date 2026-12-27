<?php

declare(strict_types=1);

require dirname(__DIR__) . '/src/php/bootstrap.php';

$publicElection = ['organization_id' => null];
$organizationElection = ['organization_id' => 42];
$cases = [
    ['public election accepts voter', $publicElection, ['id' => 1, 'role' => 'voter', 'organization_id' => null], true],
    ['public election accepts platform admin', $publicElection, ['id' => 2, 'role' => 'admin', 'organization_id' => null], true],
    ['public election rejects observer', $publicElection, ['id' => 3, 'role' => 'observer', 'organization_id' => null], false],
    ['organization voter in same org may vote', $organizationElection, ['id' => 4, 'role' => 'voter', 'organization_id' => 42], true],
    ['organization admin in same org may vote', $organizationElection, ['id' => 5, 'role' => 'org_admin', 'organization_id' => 42], true],
    ['organization observer may not vote', $organizationElection, ['id' => 6, 'role' => 'observer', 'organization_id' => 42], false],
    ['member of another org may not vote', $organizationElection, ['id' => 7, 'role' => 'voter', 'organization_id' => 99], false],
    ['platform admin without org membership may not vote in org election', $organizationElection, ['id' => 8, 'role' => 'admin', 'organization_id' => null], false],
    ['unauthenticated user may not vote', $organizationElection, null, false],
];

foreach ($cases as [$name, $election, $user, $expected]) {
    $actual = can_vote_in_election($election, $user);
    if ($actual !== $expected) {
        throw new RuntimeException(sprintf('%s: expected %s, got %s', $name, $expected ? 'allowed' : 'denied', $actual ? 'allowed' : 'denied'));
    }
}

echo count($cases) . " election-voter eligibility checks passed.\n";
