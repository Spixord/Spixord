FROM mcr.microsoft.com/dotnet/sdk:9.0

ENV DOTNET_CLI_TELEMETRY_OPTOUT=1
ENV PATH="/root/.dotnet/tools:/root/.npm-global/bin:${PATH}"

# deps + Node (you can pin Node version if desired)
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl ca-certificates gnupg git build-essential nodejs npm \
 && rm -rf /var/lib/apt/lists/*

# ensure npm global prefix exists (optional but avoids permission warnings)
RUN mkdir -p /root/.npm-global \
 && npm config set prefix /root/.npm-global

# CLI tools
RUN npm install -g get-graphql-schema \
 && dotnet tool install --global HotChocolate.Fusion.CommandLine \
 && dotnet new install HotChocolate.Templates

WORKDIR /app

# copy entrypoint and scripts
COPY scripts/entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

EXPOSE 5098

ENTRYPOINT ["/app/entrypoint.sh"]
