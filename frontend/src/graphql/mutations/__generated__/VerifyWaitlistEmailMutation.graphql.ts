/**
 * @generated SignedSource<<149b24b9f360d70f91d5bd301f9d99e6>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type VerifyWaitlistEmailInput = {
  clientMutationId?: string | null | undefined;
  code: string;
  email: string;
};
export type VerifyWaitlistEmailMutation$variables = {
  input: VerifyWaitlistEmailInput;
};
export type VerifyWaitlistEmailMutation$data = {
  readonly verifyWaitlistEmail: {
    readonly clientMutationId: string | null | undefined;
    readonly errors: ReadonlyArray<string | null | undefined> | null | undefined;
    readonly success: boolean | null | undefined;
  } | null | undefined;
};
export type VerifyWaitlistEmailMutation = {
  response: VerifyWaitlistEmailMutation$data;
  variables: VerifyWaitlistEmailMutation$variables;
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
    "concreteType": "VerifyWaitlistEmailPayload",
    "kind": "LinkedField",
    "name": "verifyWaitlistEmail",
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
    "name": "VerifyWaitlistEmailMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "VerifyWaitlistEmailMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "69f38666bb85d70f01e63b2e9b1683c6",
    "id": null,
    "metadata": {},
    "name": "VerifyWaitlistEmailMutation",
    "operationKind": "mutation",
    "text": "mutation VerifyWaitlistEmailMutation(\n  $input: VerifyWaitlistEmailInput!\n) {\n  verifyWaitlistEmail(input: $input) {\n    clientMutationId\n    success\n    errors\n  }\n}\n"
  }
};
})();

(node as any).hash = "03d3d844917b3fa62e0dec11542de4b3";

export default node;
