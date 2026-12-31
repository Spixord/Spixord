FROM hashicorp/terraform:1.17

RUN apk add --no-cache bash curl netcat-openbsd aws-cli \
 && apk upgrade --no-cache libexpat \
 && aws --version

WORKDIR /terraform

ENTRYPOINT ["/bin/bash"]
