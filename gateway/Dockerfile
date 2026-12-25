FROM mcr.microsoft.com/dotnet/sdk:10.0

ENV DOTNET_CLI_TELEMETRY_OPTOUT=1 \
    DOTNET_ROLL_FORWARD=Major
ENV PATH="/root/.dotnet/tools:/root/.npm-global/bin:${PATH}"

RUN apt-get update \
 && apt-get install -y --no-install-recommends netcat-openbsd curl ca-certificates gnupg git build-essential nodejs npm \
 && rm -rf /var/lib/apt/lists/*

# ensure npm global prefix exists
RUN mkdir -p /root/.npm-global \
 && npm config set prefix /root/.npm-global

# CLI tools
RUN npm install -g get-graphql-schema \
    && dotnet tool install --global HotChocolate.Fusion.CommandLine --version 14.3.8 \
    && dotnet new install HotChocolate.Templates

WORKDIR /app

COPY scripts/entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

EXPOSE 5098

ENTRYPOINT ["/app/entrypoint.sh"]
