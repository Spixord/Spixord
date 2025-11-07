FROM alpine:3.18

# Install Terraform and other dependencies
RUN apk add --no-cache \
    terraform \
    bash \
    curl \
    netcat-openbsd \
    aws-cli

WORKDIR /terraform

ENTRYPOINT ["/bin/bash"]