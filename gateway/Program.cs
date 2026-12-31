using HotChocolate.AspNetCore;
using HotChocolate.Execution;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using HotChocolate.Fusion;

var MyAllowSpecificOrigins = "_AllowFrontendOrigins";
var builder = WebApplication.CreateBuilder(args);

// Configure HttpClient
builder.Services.AddHttpClient("Fusion")
    .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { UseCookies = false })
    .AddHttpMessageHandler(sp => new AuthorizationHandler(sp.GetRequiredService<IHttpContextAccessor>()));

builder.Services.AddCors(options =>
{
    options.AddPolicy(name: MyAllowSpecificOrigins, policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://frontend:5173", "http://localhost:80", "http://localhost")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services
    .AddGraphQLServer()
    .AddType<GenericScalarType>()
    .AddType<JsonStringType>();

builder.Services.AddHttpContextAccessor();

// Configure Fusion Gateway
builder.Services
    .AddFusionGatewayServer()
    .ConfigureFromFile("./gateway.fgp");

var app = builder.Build();
app.UseCors(MyAllowSpecificOrigins);
app.MapGraphQL().WithOptions(new GraphQLServerOptions
{
    Tool = { Enable = app.Environment.IsDevelopment() }
});
app.RunWithGraphQLCommands(args);

public class AuthorizationHandler : DelegatingHandler
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public AuthorizationHandler(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        var context = _httpContextAccessor.HttpContext;

        if (context?.Request.Headers.TryGetValue("Authorization", out var authHeader) == true)
        {
            request.Headers.TryAddWithoutValidation("Authorization", authHeader.ToString());
        }

        if (context?.Request.Headers.TryGetValue("X-CSRFToken", out var csrfHeader) == true)
        {
            request.Headers.TryAddWithoutValidation("X-CSRFToken", csrfHeader.ToString());
        }

        if (context?.Request.Headers.TryGetValue("Cookie", out var cookies) == true)
        {
            request.Headers.TryAddWithoutValidation("Cookie", cookies.ToString());
        }

        // Must be BEFORE SendAsync
        if (context?.Request.Headers.TryGetValue("Origin", out var origin) == true)
        {
            request.Headers.TryAddWithoutValidation("Origin", origin.ToString());
        }

        if (context?.Request.Headers.TryGetValue("Referer", out var referer) == true)
        {
            request.Headers.TryAddWithoutValidation("Referer", referer.ToString());
        }

        if (context?.Request.Headers.TryGetValue("X-Forwarded-For", out var forwardedFor) == true)
        {
            request.Headers.TryAddWithoutValidation("X-Forwarded-For", forwardedFor.ToString());
        }

        var response = await base.SendAsync(request, cancellationToken);

        if (context != null && response.Headers.TryGetValues("Set-Cookie", out var setCookies))
        {
            foreach (var cookie in setCookies)
            {
                context.Response.Headers.Append("Set-Cookie", cookie);
            }
        }

        return response;
    }
}
