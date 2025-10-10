# Air Hockey Client - Cloud Run Deployment Script (PowerShell)
# This script automates the deployment of the air hockey client to Google Cloud Run

# Configuration - UPDATE THESE VALUES
$PROJECT_ID = "psquared-463805"
$SERVICE_NAME = "air-hockey-client"
$REGION = "us-central1"
$REPOSITORY = "air-hockey-repo"
$IMAGE_NAME = "$REGION-docker.pkg.dev/$PROJECT_ID/$REPOSITORY/$SERVICE_NAME"

Write-Host "🚀 Air Hockey Client Cloud Run Deployment" -ForegroundColor Green
Write-Host "================================="

function Check-Dependencies {
    Write-Host "Checking dependencies..." -ForegroundColor Yellow
    
    if (!(Get-Command gcloud -ErrorAction SilentlyContinue)) {
        Write-Host "❌ gcloud CLI is not installed. Please install it first." -ForegroundColor Red
        Write-Host "Visit: https://cloud.google.com/sdk/docs/install"
        exit 1
    }
    
    if (!(Get-Command docker -ErrorAction SilentlyContinue)) {
        Write-Host "❌ Docker is not installed. Please install it first." -ForegroundColor Red
        Write-Host "Visit: https://docs.docker.com/get-docker/"
        exit 1
    }
    
    Write-Host "✅ Dependencies check passed" -ForegroundColor Green
}

function Setup-GCloud {
    Write-Host "Setting up Google Cloud..." -ForegroundColor Yellow
    
    # Set the project
    gcloud config set project $PROJECT_ID
    
    # Enable required APIs
    Write-Host "Enabling required APIs..."
    gcloud services enable run.googleapis.com
    gcloud services enable cloudbuild.googleapis.com
    gcloud services enable artifactregistry.googleapis.com
    
    # Create Artifact Registry repository if it doesn't exist (should already exist from server deployment)
    Write-Host "Ensuring Artifact Registry repository exists..."
    gcloud artifacts repositories create $REPOSITORY `
        --repository-format=docker `
        --location=$REGION `
        --description="Docker repository for air hockey" `
        --quiet 2>$null
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Repository already exists, continuing..." -ForegroundColor Yellow
    }
    
    # Configure Docker authentication for Artifact Registry
    Write-Host "Configuring Docker authentication for Artifact Registry..."
    gcloud auth configure-docker "$REGION-docker.pkg.dev" --quiet
    
    Write-Host "✅ Google Cloud setup complete" -ForegroundColor Green
}

function Build-AndPush {
    Write-Host "Building and pushing Docker image..." -ForegroundColor Yellow
    
    # Build the Docker image
    docker build -t $IMAGE_NAME .
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Docker build failed" -ForegroundColor Red
        exit 1
    }
    
    # Push the image to Artifact Registry
    docker push $IMAGE_NAME
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Docker push failed" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "✅ Docker image built and pushed successfully" -ForegroundColor Green
}

function Deploy-ToCloudRun {
    Write-Host "Deploying to Cloud Run..." -ForegroundColor Yellow
    
    gcloud run deploy $SERVICE_NAME `
        --image $IMAGE_NAME `
        --platform managed `
        --region $REGION `
        --allow-unauthenticated `
        --port 8080 `
        --memory 256Mi `
        --cpu 0.5 `
        --concurrency 1000 `
        --max-instances 10 `
        --set-env-vars "NODE_ENV=production" `
        --timeout 300
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Cloud Run deployment failed" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "✅ Deployment successful!" -ForegroundColor Green
}

function Get-ServiceUrl {
    Write-Host "Getting service URL..." -ForegroundColor Yellow
    
    $SERVICE_URL = gcloud run services describe $SERVICE_NAME --platform managed --region $REGION --format 'value(status.url)'
    
    Write-Host "🌐 Client URL: $SERVICE_URL" -ForegroundColor Green
    Write-Host "🎮 Game Access: $SERVICE_URL" -ForegroundColor Green
}

# Main execution
Write-Host "Project ID: $PROJECT_ID"
Write-Host "Service Name: $SERVICE_NAME"
Write-Host "Region: $REGION"
Write-Host ""

Check-Dependencies
Setup-GCloud
Build-AndPush
Deploy-ToCloudRun
Get-ServiceUrl

Write-Host ""
Write-Host "🎉 Client deployment completed successfully!" -ForegroundColor Green
Write-Host "💡 Next steps:" -ForegroundColor Yellow
Write-Host "1. Open the client URL in your browser"
Write-Host "2. Test the air hockey game"
Write-Host "3. Share the URL with friends to play multiplayer"
Write-Host "4. Monitor logs: gcloud logs tail --filter=`"resource.type=cloud_run_revision AND resource.labels.service_name=$SERVICE_NAME`""