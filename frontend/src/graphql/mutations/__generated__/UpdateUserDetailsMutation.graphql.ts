/**
 * @generated SignedSource<<605e19eea73c5152e9264a1a9e84ca81>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type UpdateUserDetailsInput = {
  address?: string | null | undefined;
  clientMutationId?: string | null | undefined;
  company?: string | null | undefined;
  dateOfBirth?: any | null | undefined;
  experience?: number | null | undefined;
  firstName?: string | null | undefined;
  gender?: string | null | undefined;
  industry?: string | null | undefined;
  jobTitle?: string | null | undefined;
  lastName?: string | null | undefined;
  preferredLang?: string | null | undefined;
};
export type UpdateUserDetailsMutation$variables = {
  input: UpdateUserDetailsInput;
};
export type UpdateUserDetailsMutation$data = {
  readonly updateUserDetails: {
    readonly clientMutationId: string | null | undefined;
    readonly error: string | null | undefined;
    readonly success: boolean | null | undefined;
    readonly user: {
      readonly address: string;
      readonly company: string;
      readonly dateOfBirth: any;
      readonly email: string;
      readonly experience: number;
      readonly firstName: string;
      readonly gender: string;
      readonly id: string;
      readonly industry: string;
      readonly jobTitle: string;
      readonly lastName: string;
      readonly preferredLang: string;
    } | null | undefined;
  } | null | undefined;
};
export type UpdateUserDetailsMutation = {
  response: UpdateUserDetailsMutation$data;
  variables: UpdateUserDetailsMutation$variables;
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
    "concreteType": "UpdateUserDetailsPayload",
    "kind": "LinkedField",
    "name": "updateUserDetails",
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
        "concreteType": "UserNode",
        "kind": "LinkedField",
        "name": "user",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "id",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "firstName",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "lastName",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "email",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "dateOfBirth",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "address",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "company",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "experience",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "gender",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "industry",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "jobTitle",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "preferredLang",
            "storageKey": null
          }
        ],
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
    "name": "UpdateUserDetailsMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "UpdateUserDetailsMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "45bce95b8881f8b15d9b142f3e18d8ed",
    "id": null,
    "metadata": {},
    "name": "UpdateUserDetailsMutation",
    "operationKind": "mutation",
    "text": "mutation UpdateUserDetailsMutation(\n  $input: UpdateUserDetailsInput!\n) {\n  updateUserDetails(input: $input) {\n    clientMutationId\n    user {\n      id\n      firstName\n      lastName\n      email\n      dateOfBirth\n      address\n      company\n      experience\n      gender\n      industry\n      jobTitle\n      preferredLang\n    }\n    success\n    error\n  }\n}\n"
  }
};
})();

(node as any).hash = "069666a0de88658e1a743ac3f798a187";

export default node;
