# Use with an explicit AWS profile. This check never creates or changes AWS resources.
param(
    [Parameter(Mandatory)][ValidatePattern('^[0-9]{12}$')][string]$ExpectedAccount,
    [string]$ProfileName = 'kindways'
)
$ErrorActionPreference = 'Stop'
$region = 'ap-south-1'
$common = @('--profile',$ProfileName,'--no-cli-pager','--cli-connect-timeout','5','--cli-read-timeout','10')
$actualRegion = & aws configure get region --profile $ProfileName
if ($LASTEXITCODE -ne 0 -or $actualRegion -ne $region) { throw 'The selected profile must be configured for Mumbai.' }
$arn = & aws sts get-caller-identity @common --region $region --query Arn --output text
if ($LASTEXITCODE -ne 0) { throw 'AWS identity could not be verified. Sign in with the dedicated user first.' }
if ($arn -cne "arn:aws:iam::${ExpectedAccount}:user/kindways-deployer") {
    throw 'Wrong account or identity. This check only accepts the dedicated KindWays user.'
}
Write-Output 'Confirmed the expected non-root user and Mumbai profile.'
$plan = & aws freetier get-account-plan-state @common --region us-east-1 --output json
if ($LASTEXITCODE -ne 0) { throw 'Cannot read the Free account plan. Verify it in Billing before deployment.' }
$state = $plan | ConvertFrom-Json
if ($state.accountId -ne $ExpectedAccount -or $state.accountPlanType -ne 'FREE' -or
    $state.accountPlanStatus -ne 'ACTIVE' -or $state.accountPlanRemainingCredits.unit -ne 'USD' -or
    [decimal]$state.accountPlanRemainingCredits.amount -le 0) {
    throw 'An active Free account with available USD credits could not be confirmed.'
}
Write-Output ("Free plan confirmed. Remaining credit USD {0}. Expires {1}." -f $state.accountPlanRemainingCredits.amount,$state.accountPlanExpirationDate)
Write-Output 'Identity and credit checks passed. Deployment permissions require a separate live test.'
