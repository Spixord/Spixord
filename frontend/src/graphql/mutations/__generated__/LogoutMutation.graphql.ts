/**
 * @generated SignedSource<<8710b2889d10c04970aa74d3f5ec2ca1>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type LogoutMutation$variables = Record<PropertyKey, never>;
export type LogoutMutation$data = {
  readonly deleteRefreshTokenCookie: {
    readonly deleted: boolean;
  } | null | undefined;
  readonly deleteTokenCookie: {
    readonly deleted: boolean;
  } | null | undefined;
};
export type LogoutMutation = {
  response: LogoutMutation$data;
  variables: LogoutMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "kind": "Literal",
    "name": "input",
    "value": {}
  }
],
v1 = [
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "deleted",
    "storageKey": null
  }
],
v2 = [
  {
    "alias": null,
    "args": (v0/*: any*/),
    "concreteType": "DeleteJSONWebTokenCookiePayload",
    "kind": "LinkedField",
    "name": "deleteTokenCookie",
    "plural": false,
    "selections": (v1/*: any*/),
    "storageKey": "deleteTokenCookie(input:{})"
  },
  {
    "alias": null,
    "args": (v0/*: any*/),
    "concreteType": "DeleteRefreshTokenCookiePayload",
    "kind": "LinkedField",
    "name": "deleteRefreshTokenCookie",
    "plural": false,
    "selections": (v1/*: any*/),
    "storageKey": "deleteRefreshTokenCookie(input:{})"
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "LogoutMutation",
    "selections": (v2/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "LogoutMutation",
    "selections": (v2/*: any*/)
  },
  "params": {
    "cacheID": "63618852d0a1fa9cbc06bc9d3cac4c94",
    "id": null,
    "metadata": {},
    "name": "LogoutMutation",
    "operationKind": "mutation",
    "text": "mutation LogoutMutation {\n  deleteTokenCookie(input: {}) {\n    deleted\n  }\n  deleteRefreshTokenCookie(input: {}) {\n    deleted\n  }\n}\n"
  }
};
})();

(node as any).hash = "84c9ce576b76b326594457e8e5777973";

export default node;
