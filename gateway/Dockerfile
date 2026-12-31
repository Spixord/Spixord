FROM mcr.microsoft.com/dotnet/sdk:11.0

ENV DOTNET_CLI_TELEMETRY_OPTOUT=1 \
    DOTNET_ROLL_FORWARD=Major
ENV PATH="/root/.dotnet/tools:/root/.npm-global/bin:${PATH}"

RUN apt-get update \
 && apt-get install -y --no-install-recommends netcat-openbsd curl ca-certificates gnupg git build-essential \
 && rm -rf /var/lib/apt/lists/*

# CLI tools
RUN dotnet tool install --global HotChocolate.Fusion.CommandLine --version 14.3.8 \
    && dotnet new install HotChocolate.Templates

WORKDIR /app

COPY scripts/entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

EXPOSE 5098

ENTRYPOINT ["/app/entrypoint.sh"]
