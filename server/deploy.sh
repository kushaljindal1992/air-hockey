#!/bin/bash

# Air Hockey Server - Cloud Run Deployment Script
# This script automates the deployment of the air hockey server to Google Cloud Run

# Configuration - UPDATE THESE VALUES
PROJECT_ID="psquared-463805"
SERVICE_NAME="air-hockey-server"
REGION="us-central1"
IMAGE_NAME="gcr.io/$PROJECT_ID/$SERVICE_NAME"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 Air Hockey Server Cloud Run Deployment${NC}"
echo "================================="

# Check if required tools are installed
check_dependencies() {
    echo -e "${YELLOW}Checking dependencies...${NC}"
    
    if ! command -v gcloud &> /dev/null; then
        echo -e "${RED}❌ gcloud CLI is not installed. Please install it first.${NC}"
        echo "Visit: https://cloud.google.com/sdk/docs/install"
        exit 1
    fi
    
    if ! command -v docker &> /dev/null; then
        echo -e "${RED}❌ Docker is not installed. Please install it first.${NC}"
        echo "Visit: https://docs.docker.com/get-docker/"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Dependencies check passed${NC}"
}

# Authenticate and set project
setup_gcloud() {
    echo -e "${YELLOW}Setting up Google Cloud...${NC}"
    
    # Set the project
    gcloud config set project $PROJECT_ID
    
    # Enable required APIs
    echo "Enabling required APIs..."
    gcloud services enable run.googleapis.com
    gcloud services enable cloudbuild.googleapis.com
    gcloud services enable containerregistry.googleapis.com
    
    echo -e "${GREEN}✅ Google Cloud setup complete${NC}"
}

# Build and push Docker image
build_and_push() {
    echo -e "${YELLOW}Building and pushing Docker image...${NC}"
    
    # Build the Docker image
    docker build -t $IMAGE_NAME .
    
    if [ $? -ne 0 ]; then
        echo -e "${RED}❌ Docker build failed${NC}"
        exit 1
    fi
    
    # Push the image to Google Container Registry
    docker push $IMAGE_NAME
    
    if [ $? -ne 0 ]; then
        echo -e "${RED}❌ Docker push failed${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Docker image built and pushed successfully${NC}"
}

# Deploy to Cloud Run
deploy_to_cloud_run() {
    echo -e "${YELLOW}Deploying to Cloud Run...${NC}"
    
    gcloud run deploy $SERVICE_NAME \
        --image $IMAGE_NAME \
        --platform managed \
        --region $REGION \
        --allow-unauthenticated \
        --port 8080 \
        --memory 512Mi \
        --cpu 1 \
        --concurrency 1000 \
        --max-instances 10 \
        --set-env-vars "NODE_ENV=production" \
        --timeout 300
    
    if [ $? -ne 0 ]; then
        echo -e "${RED}❌ Cloud Run deployment failed${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Deployment successful!${NC}"
}

# Get service URL
get_service_url() {
    echo -e "${YELLOW}Getting service URL...${NC}"
    
    SERVICE_URL=$(gcloud run services describe $SERVICE_NAME --platform managed --region $REGION --format 'value(status.url)')
    
    echo -e "${GREEN}🌐 Service URL: $SERVICE_URL${NC}"
    echo -e "${GREEN}🏥 Health check: $SERVICE_URL/health${NC}"
}

# Main execution
main() {
    echo "Project ID: $PROJECT_ID"
    echo "Service Name: $SERVICE_NAME"
    echo "Region: $REGION"
    echo ""
    
    check_dependencies
    setup_gcloud
    build_and_push
    deploy_to_cloud_run
    get_service_url
    
    echo ""
    echo -e "${GREEN}🎉 Deployment completed successfully!${NC}"
    echo -e "${YELLOW}💡 Next steps:${NC}"
    echo "1. Update your client configuration to use the new server URL"
    echo "2. Test the WebSocket connection with the deployed service"
    echo "3. Monitor logs: gcloud logs tail --filter=\"resource.type=cloud_run_revision AND resource.labels.service_name=$SERVICE_NAME\""
}

# Run the main function
main