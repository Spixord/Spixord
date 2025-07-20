using HotChocolate.Language;
using HotChocolate.Types;
using System;
using System.Text.Json;

public class JsonStringType : ScalarType<JsonElement, StringValueNode>
{
    public JsonStringType() : base("JSONString", BindingBehavior.Explicit) { }

    protected override JsonElement ParseLiteral(StringValueNode valueSyntax)
    {
        if (valueSyntax is null || string.IsNullOrEmpty(valueSyntax.Value))
        {
            throw new ArgumentException("Invalid JSON String");
        }

        return JsonDocument.Parse(valueSyntax.Value).RootElement;
    }

    protected override StringValueNode ParseValue(JsonElement runtimeValue)
    {
        return new StringValueNode(runtimeValue.ToString());
    }

    public override IValueNode ParseResult(object? resultValue)
    {
        if (resultValue is string jsonString)
        {
            return new StringValueNode(jsonString);
        }

        throw new ArgumentException("Expected a valid JSON string");
    }

    public override object Serialize(object value)
    {
        if (value is JsonElement jsonElement)
        {
            return jsonElement.ToString();
        }

        throw new ArgumentException("Value is not a valid JSON object");
    }
}
