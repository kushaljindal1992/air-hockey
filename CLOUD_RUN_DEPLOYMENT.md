# Air Hockey Server - Cloud Run Deployment Guide

This guide provides comprehensive instructions for deploying your Air Hockey server to Google Cloud Run.

## 📋 Prerequisites

Before you begin, ensure you have:

1. **Google Cloud Account**: With billing enabled
2. **Google Cloud SDK**: Install from [here](https://cloud.google.com/sdk/docs/install)
3. **Docker**: Install from [here](https://docs.docker.com/get-docker/)
4. **Google Cloud Project**: Created with Cloud Run API enabled

## 🚀 Quick Deployment (Recommended)

### Option 1: Using the Automated Script (Windows PowerShell)

1. **Update Configuration**: Edit `deploy.ps1` and set your project details:
   ```powershell
   $PROJECT_ID = "your-actual-project-id"
   $SERVICE_NAME = "air-hockey-server"  # Can be customized
   $REGION = "us-central1"              # Choose your preferred region
   ```

2. **Run the Deployment Script**:
   ```powershell
   cd server
   .\deploy.ps1
   ```

### Option 2: Using the Automated Script (Linux/macOS)

1. **Make the script executable**:
   ```bash
   chmod +x server/deploy.sh
   ```

2. **Update Configuration**: Edit `deploy.sh` and set your project details:
   ```bash
   PROJECT_ID="your-actual-project-id"
   SERVICE_NAME="air-hockey-server"
   REGION="us-central1"
   ```

3. **Run the Deployment Script**:
   ```bash
   cd server
   ./deploy.sh
   ```

## 🔧 Manual Deployment Steps

If you prefer to deploy manually or want to understand each step:

### Step 1: Set up Google Cloud

```powershell
# Authenticate with Google Cloud
gcloud auth login

# Set your project ID
gcloud config set project YOUR_PROJECT_ID

# Enable required APIs
gcloud services enable run.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable containerregistry.googleapis.com
```

### Step 2: Build and Push Docker Image

```powershell
# Navigate to the server directory
cd server

# Build the Docker image
docker build -t gcr.io/YOUR_PROJECT_ID/air-hockey-server .

# Push to Google Container Registry
docker push gcr.io/YOUR_PROJECT_ID/air-hockey-server
```

### Step 3: Deploy to Cloud Run

```powershell
gcloud run deploy air-hockey-server `
  --image gcr.io/YOUR_PROJECT_ID/air-hockey-server `
  --platform managed `
  --region us-central1 `
  --allow-unauthenticated `
  --port 8080 `
  --memory 512Mi `
  --cpu 1 `
  --concurrency 1000 `
  --max-instances 10 `
  --set-env-vars "NODE_ENV=production" `
  --timeout 300
```

## 🔄 Automated CI/CD Deployment

For continuous deployment when you push code to your repository:

### Step 1: Set up Cloud Build Trigger

1. **Connect your repository** to Cloud Build:
   ```powershell
   gcloud builds triggers create github `
     --repo-name="air-hockey" `
     --repo-owner="YOUR_GITHUB_USERNAME" `
     --branch-pattern="^main$" `
     --build-config="cloudbuild.yaml"
   ```

2. **Grant Cloud Build permissions**:
   ```powershell
   # Get the Cloud Build service account
   $PROJECT_NUMBER = gcloud projects describe YOUR_PROJECT_ID --format="value(projectNumber)"
   $CLOUD_BUILD_SA = "$PROJECT_NUMBER@cloudbuild.gserviceaccount.com"

   # Grant Cloud Run Admin role
   gcloud projects add-iam-policy-binding YOUR_PROJECT_ID `
     --member="serviceAccount:$CLOUD_BUILD_SA" `
     --role="roles/run.admin"

   # Grant Service Account User role
   gcloud projects add-iam-policy-binding YOUR_PROJECT_ID `
     --member="serviceAccount:$CLOUD_BUILD_SA" `
     --role="roles/iam.serviceAccountUser"
   ```

### Step 2: Trigger Deployment

Now, every time you push to the `main` branch, Cloud Build will automatically:
1. Build your Docker image
2. Push it to Container Registry
3. Deploy the new version to Cloud Run

## 🌐 Updating Client Configuration

After deployment, update your client to connect to the new server:

1. **Get your service URL**:
   ```powershell
   gcloud run services describe air-hockey-server --platform managed --region us-central1 --format 'value(status.url)'
   ```

2. **Update client configuration**: Replace the local server URL in your client code with the Cloud Run URL.

## 📊 Monitoring and Logs

### View Logs
```powershell
# Real-time logs
gcloud logs tail --filter="resource.type=cloud_run_revision AND resource.labels.service_name=air-hockey-server"

# View recent logs
gcloud logs read --filter="resource.type=cloud_run_revision AND resource.labels.service_name=air-hockey-server" --limit=50
```

### Monitor Performance
```powershell
# Get service details
gcloud run services describe air-hockey-server --platform managed --region us-central1

# View metrics in Cloud Console
# Navigate to: Cloud Run → air-hockey-server → Metrics tab
```

## 🔧 Configuration Options

### Environment Variables
You can set additional environment variables during deployment:

```powershell
gcloud run deploy air-hockey-server `
  --image gcr.io/YOUR_PROJECT_ID/air-hockey-server `
  --set-env-vars "NODE_ENV=production,LOG_LEVEL=info,REDIS_URL=your-redis-url"
```

### Resource Allocation
Adjust resources based on your needs:

```powershell
# For higher traffic
gcloud run services update air-hockey-server `
  --memory 1Gi `
  --cpu 2 `
  --max-instances 50 `
  --concurrency 1000
```

### Custom Domain
To use a custom domain:

1. **Add domain mapping**:
   ```powershell
   gcloud run domain-mappings create --service air-hockey-server --domain your-domain.com --region us-central1
   ```

2. **Update DNS records** as instructed by the command output.

## 🛠 Troubleshooting

### Common Issues

1. **Build Failures**:
   - Check Dockerfile syntax
   - Ensure all dependencies are listed in package.json
   - Verify TypeScript compilation works locally

2. **Deployment Failures**:
   - Check if APIs are enabled
   - Verify IAM permissions
   - Ensure project billing is enabled

3. **WebSocket Connection Issues**:
   - Cloud Run supports WebSocket connections
   - Ensure your client uses WSS (secure WebSocket) for HTTPS URLs
   - Check CORS configuration in your server

4. **Performance Issues**:
   - Monitor memory and CPU usage
   - Adjust concurrency settings
   - Consider using Cloud SQL or Redis for session storage

### Health Check

Your server includes a health endpoint at `/health`. Test it:

```powershell
curl "https://your-service-url.run.app/health"
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2025-10-10T..."
}
```

## 📈 Scaling Considerations

For production use:

1. **Database**: Consider Cloud SQL or Firestore for persistent data
2. **Session Storage**: Use Redis for multi-instance session management
3. **Load Balancing**: Cloud Run automatically handles this
4. **Monitoring**: Set up Cloud Monitoring alerts
5. **Security**: Implement authentication and rate limiting

## 💰 Cost Optimization

- Cloud Run charges only for actual usage
- Set appropriate max-instances to control costs
- Use concurrency to handle multiple connections per instance
- Monitor usage in Cloud Console

## 🆘 Support

- [Cloud Run Documentation](https://cloud.google.com/run/docs)
- [Google Cloud Support](https://cloud.google.com/support)
- [Stack Overflow - google-cloud-run](https://stackoverflow.com/questions/tagged/google-cloud-run)

---

## 📝 Next Steps

After successful deployment:

1. ✅ Test the server health endpoint
2. ✅ Update client configuration
3. ✅ Test WebSocket connections
4. ✅ Monitor logs and performance
5. ✅ Set up domain (optional)
6. ✅ Configure CI/CD (optional)

Your Air Hockey server should now be running on Cloud Run! 🎉