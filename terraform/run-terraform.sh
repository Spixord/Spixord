#!/bin/bash
set -e

# Ensure we're using the virtual environment
export PATH="/terraform/venv/bin:$PATH"

echo "Starting Terraform service..."
echo "Current directory: $(pwd)"
echo "Listing files:"
ls -la

# Wait for localstack to be ready (with timeout)
echo "Waiting for LocalStack to be ready on localstack:4566..."
MAX_RETRIES=30
count=0
while ! nc -z localstack 4566 && [ $count -lt $MAX_RETRIES ]; do
  echo "LocalStack not ready yet ($count/$MAX_RETRIES)... waiting"
  sleep 5
  count=$((count+1))
done

if [ $count -eq $MAX_RETRIES ]; then
  echo "ERROR: LocalStack didn't become ready in time"
  exit 1
fi

echo "LocalStack is ready!"
echo "Testing connection to LocalStack:"
curl -s http://localstack:4566/_localstack/health | grep -v "null"

# Navigate to the Terraform directory
echo "Switching to environments/dev directory..."
cd environments/dev || { echo "Directory environments/dev not found! Exiting..."; exit 1; }

# Run Terraform
echo "Running Terraform init..."
tflocal init

echo "Running Terraform apply..."
tflocal apply -auto-approve

# Verify S3 bucket exists
#echo "Verifying S3 bucket..."
#aws --endpoint-url=http://localstack:4566 s3api list-buckets
#
## Verify CORS configuration
#echo "Verifying CORS configuration..."
#aws --endpoint-url=http://localstack:4566 s3api get-bucket-cors --bucket application-bucket

echo "Setup completed successfully!"

# Keep the container running to maintain logs and allow debugging
echo "Terraform setup complete. Container will remain running for debugging."
echo "To access the container, use: docker exec -it <container_id> /bin/bash"
# Sleep indefinitely to keep the container running
tail -f /dev/null