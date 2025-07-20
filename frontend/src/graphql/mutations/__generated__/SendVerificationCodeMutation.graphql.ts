/**
 * @generated SignedSource<<1405a31e0c6798032feef51ebe331610>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type SendVerificationCodeInput = {
  clientMutationId?: string | null | undefined;
  email: string;
};
export type SendVerificationCodeMutation$variables = {
  input: SendVerificationCodeInput;
};
export type SendVerificationCodeMutation$data = {
  readonly sendVerificationEmail: {
    readonly clientMutationId: string | null | undefined;
    readonly errors: ReadonlyArray<string | null | undefined> | null | undefined;
    readonly success: boolean | null | undefined;
  } | null | undefined;
};
export type SendVerificationCodeMutation = {
  response: SendVerificationCodeMutation$data;
  variables: SendVerificationCodeMutation$variables;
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
    "concreteType": "SendVerificationCodePayload",
    "kind": "LinkedField",
    "name": "sendVerificationEmail",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "clientMutationId",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "success",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "errors",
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
    "name": "SendVerificationCodeMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "SendVerificationCodeMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "efcd7801f698bc6cb157502f46c602e0",
    "id": null,
    "metadata": {},
    "name": "SendVerificationCodeMutation",
    "operationKind": "mutation",
    "text": "mutation SendVerificationCodeMutation(\n  $input: SendVerificationCodeInput!\n) {\n  sendVerificationEmail(input: $input) {\n    clientMutationId\n    success\n    errors\n  }\n}\n"
  }
};
})();

(node as any).hash = "2ee62996abdc01d33add12013dabd622";

export default node;
