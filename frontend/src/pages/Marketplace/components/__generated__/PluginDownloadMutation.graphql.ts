/**
 * @generated SignedSource<<0b701cfb5d736314135445c70bdd5250>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PluginDownloadMutationInput = {
  assetId: string;
  clientMutationId?: string | null | undefined;
  maxVersion: number;
};
export type PluginDownloadMutation$variables = {
  input: PluginDownloadMutationInput;
};
export type PluginDownloadMutation$data = {
  readonly pluginDownload: {
    readonly url: string;
  } | null | undefined;
};
export type PluginDownloadMutation = {
  response: PluginDownloadMutation$data;
  variables: PluginDownloadMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "input"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      }
    ],
    "concreteType": "PluginDownloadMutationPayload",
    "kind": "LinkedField",
    "name": "pluginDownload",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "url",
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "PluginDownloadMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "PluginDownloadMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "f3c618c166d0c47083f21b51384635ea",
    "id": null,
    "metadata": {},
    "name": "PluginDownloadMutation",
    "operationKind": "mutation",
    "text": "mutation PluginDownloadMutation(\n  $input: PluginDownloadMutationInput!\n) {\n  pluginDownload(input: $input) {\n    url\n  }\n}\n"
  }
};
})();

(node as any).hash = "d3963a6788ef2f0749d0127a91a2b072";

export default node;
