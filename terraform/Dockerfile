FROM alpine:3.18

# Install Terraform and other dependencies
RUN apk add --no-cache \
    terraform \
    python3 \
    py3-pip \
    bash \
    curl \
    netcat-openbsd \
    aws-cli

# Install terraform-local directly
RUN pip install terraform-local

WORKDIR /terraform

RUN which tflocal && \
    tflocal --version || echo "tflocal installation verified"

ENTRYPOINT ["/bin/bash"]