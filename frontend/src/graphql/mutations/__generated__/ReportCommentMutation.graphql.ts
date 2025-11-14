/**
 * @generated SignedSource<<b6efa65715850c48f563fe126950691d>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ReportCommentMutationInput = {
  clientMutationId?: string | null | undefined;
  commentId: string;
  reason?: string | null | undefined;
};
export type ReportCommentMutation$variables = {
  input: ReportCommentMutationInput;
};
export type ReportCommentMutation$data = {
  readonly reportComment: {
    readonly error: string | null | undefined;
    readonly success: boolean | null | undefined;
  } | null | undefined;
};
export type ReportCommentMutation = {
  response: ReportCommentMutation$data;
  variables: ReportCommentMutation$variables;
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
    "concreteType": "ReportCommentMutationPayload",
    "kind": "LinkedField",
    "name": "reportComment",
    "plural": false,
    "selections": [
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
        "name": "error",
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
    "name": "ReportCommentMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "ReportCommentMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "8f0d7707bd317b1f239578388f333e0a",
    "id": null,
    "metadata": {},
    "name": "ReportCommentMutation",
    "operationKind": "mutation",
    "text": "mutation ReportCommentMutation(\n  $input: ReportCommentMutationInput!\n) {\n  reportComment(input: $input) {\n    success\n    error\n  }\n}\n"
  }
};
})();

(node as any).hash = "5c4e2b009f2cb70c7d04a3a9cd330e96";

export default node;
