# Air Hockey - Deploy to Google Cloud Run (PowerShell)
# Make sure you have gcloud CLI installed and authenticated

param(
    [string]$ProjectId = "psquared-463805",
    [string]$Region = "asia-south2"
)


$ServiceName = "air-hockey"

Write-Host "Deploying Air Hockey to Google Cloud Run" -ForegroundColor Green
Write-Host "Project ID: $ProjectId" -ForegroundColor Cyan
Write-Host "Region: $Region" -ForegroundColor Cyan
Write-Host "Service Name: $ServiceName" -ForegroundColor Cyan

# Check if gcloud is installed
if (!(Get-Command gcloud -ErrorAction SilentlyContinue)) {
    Write-Host "❌ gcloud CLI is not installed. Please install it first." -ForegroundColor Red
    Write-Host "   Visit: https://cloud.google.com/sdk/docs/install" -ForegroundColor Yellow
    exit 1
}

# Check if user is authenticated
$authCheck = gcloud auth list --filter=status:ACTIVE --format="value(account)" 2>$null
if ([string]::IsNullOrEmpty($authCheck)) {
    Write-Host "❌ Not authenticated with gcloud. Please run:" -ForegroundColor Red
    Write-Host "   gcloud auth login" -ForegroundColor Yellow
    exit 1
}

try
{
    # Set the project
    Write-Host "Setting project to $ProjectId" -ForegroundColor Blue
    gcloud config set project $ProjectId

    # Enable required APIs
    Write-Host "Enabling required APIs..." -ForegroundColor Blue
    gcloud services enable cloudbuild.googleapis.com
    gcloud services enable run.googleapis.com
    gcloud services enable containerregistry.googleapis.com

    # Build and deploy using Cloud Build
    Write-Host "Building and deploying with Cloud Build..." -ForegroundColor Blue
    gcloud builds submit --config cloudbuild.yaml

    Write-Host "Deployment completed!" -ForegroundColor Green
    Write-Host ""
    $currentProject = gcloud config get-value project
    Write-Host "Your Air Hockey game should be available at:" -ForegroundColor Green
    Write-Host "   https://air-hockey-$currentProject-uc.a.run.app" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "To view logs:" -ForegroundColor Yellow
    Write-Host "   gcloud run logs tail air-hockey --region=$Region" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "To update the service:" -ForegroundColor Yellow
    Write-Host "   .\deploy.ps1 -ProjectId $ProjectId -Region $Region" -ForegroundColor Cyan

}
catch
{
    Write-Host "❌ Deployment failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}