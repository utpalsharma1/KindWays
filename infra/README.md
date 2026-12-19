# KindWays AWS access check

These templates are for an isolated access test in Mumbai. They do not host the application or accept real shelter data.

1. After AWS activates the account, an authorized IAM operator can create a separate CloudFormation stack named `kindways-access` from `access.yaml`. Review the two named IAM resources before creation. The template defines a group and a Lambda execution role. It creates no users, passwords or keys.
2. Assign the group only to the dedicated `kindways-deployer` console user. Enable MFA. Use a local browser session for this user when signing in to the CLI. Do not select the root account.
3. From the repository root, configure the named profile for Mumbai and use temporary credentials. For an existing profile, first confirm that it belongs to KindWays.

```powershell
aws configure set region ap-south-1 --profile kindways
aws login --profile kindways
.\infra\check-access.ps1 -ExpectedAccount (Read-Host 'Expected AWS account number')
```

Stop on any failure. Check the account plan in Billing if the Free Tier API is unavailable. The check reports the balance and does not create a budget or cap spending.

## Disposable test

Use only after the checks pass and when the stack name is unused. Launch `probe.yaml` with CloudFormation CreateStack directly using the template body, avoiding an S3 packaging bucket. This consumes AWS resources and can use credits. Invoke `kindways-probe` synchronously with an empty JSON object. Expect one committed claim, a rejected duplicate, and no partial write. The test exercises sequential conditional transactions. A separate concurrent test is required for the app.

Remove only the newly created `kindways-probe` stack after verification and wait for deletion. The table contains disposable synthetic test rows. The access group and runtime role persist separately. Remove the user from the group before retiring the access stack. Sign out with `aws logout --profile kindways`.

Keep credentials, login caches, account numbers and real user data out of Git.
