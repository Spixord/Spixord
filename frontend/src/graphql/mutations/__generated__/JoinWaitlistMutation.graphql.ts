/**
 * @generated SignedSource<<922d0c3bd51c8d38587bd0aa26c66419>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type JoinWaitlistInput = {
  clientMutationId?: string | null | undefined;
  email: string;
};
export type JoinWaitlistMutation$variables = {
  input: JoinWaitlistInput;
};
export type JoinWaitlistMutation$data = {
  readonly joinWaitlist: {
    readonly clientMutationId: string | null | undefined;
    readonly errors: ReadonlyArray<string | null | undefined> | null | undefined;
    readonly success: boolean | null | undefined;
  } | null | undefined;
};
export type JoinWaitlistMutation = {
  response: JoinWaitlistMutation$data;
  variables: JoinWaitlistMutation$variables;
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
    "concreteType": "JoinWaitlistPayload",
    "kind": "LinkedField",
    "name": "joinWaitlist",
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
    "name": "JoinWaitlistMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "JoinWaitlistMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "471b9a07ba2902970867a42f82da3d67",
    "id": null,
    "metadata": {},
    "name": "JoinWaitlistMutation",
    "operationKind": "mutation",
    "text": "mutation JoinWaitlistMutation(\n  $input: JoinWaitlistInput!\n) {\n  joinWaitlist(input: $input) {\n    clientMutationId\n    success\n    errors\n  }\n}\n"
  }
};
})();

(node as any).hash = "5b77bcc5ca717b3bf5256773979127be";

export default node;
