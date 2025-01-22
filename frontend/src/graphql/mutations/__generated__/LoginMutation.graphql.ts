/**
 * @generated SignedSource<<40bbea23b71b3204365afc0f2356ae46>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ObtainJSONWebTokenInput = {
    clientMutationId?: string | null | undefined;
    email: string;
    password: string;
};
export type LoginMutation$variables = {
    input: ObtainJSONWebTokenInput;
};
export type LoginMutation$data = {
    readonly tokenAuth:
        | {
              readonly clientMutationId: string | null | undefined;
              readonly token: string;
              readonly user:
                  | {
                        readonly email: string;
                        readonly firstName: string;
                        readonly id: string;
                        readonly lastName: string;
                    }
                  | null
                  | undefined;
          }
        | null
        | undefined;
};
export type LoginMutation = {
    response: LoginMutation$data;
    variables: LoginMutation$variables;
};

const node: ConcreteRequest = (function () {
    var v0 = [
            {
                defaultValue: null,
                kind: 'LocalArgument',
                name: 'input',
            },
        ],
        v1 = [
            {
                alias: null,
                args: [
                    {
                        kind: 'Variable',
                        name: 'input',
                        variableName: 'input',
                    },
                ],
                concreteType: 'ObtainJSONWebTokenPayload',
                kind: 'LinkedField',
                name: 'tokenAuth',
                plural: false,
                selections: [
                    {
                        alias: null,
                        args: null,
                        kind: 'ScalarField',
                        name: 'clientMutationId',
                        storageKey: null,
                    },
                    {
                        alias: null,
                        args: null,
                        kind: 'ScalarField',
                        name: 'token',
                        storageKey: null,
                    },
                    {
                        alias: null,
                        args: null,
                        concreteType: 'UserNode',
                        kind: 'LinkedField',
                        name: 'user',
                        plural: false,
                        selections: [
                            {
                                alias: null,
                                args: null,
                                kind: 'ScalarField',
                                name: 'id',
                                storageKey: null,
                            },
                            {
                                alias: null,
                                args: null,
                                kind: 'ScalarField',
                                name: 'email',
                                storageKey: null,
                            },
                            {
                                alias: null,
                                args: null,
                                kind: 'ScalarField',
                                name: 'firstName',
                                storageKey: null,
                            },
                            {
                                alias: null,
                                args: null,
                                kind: 'ScalarField',
                                name: 'lastName',
                                storageKey: null,
                            },
                        ],
                        storageKey: null,
                    },
                ],
                storageKey: null,
            },
        ];
    return {
        fragment: {
            argumentDefinitions: v0 /*: any*/,
            kind: 'Fragment',
            metadata: null,
            name: 'LoginMutation',
            selections: v1 /*: any*/,
            type: 'Mutation',
            abstractKey: null,
        },
        kind: 'Request',
        operation: {
            argumentDefinitions: v0 /*: any*/,
            kind: 'Operation',
            name: 'LoginMutation',
            selections: v1 /*: any*/,
        },
        params: {
            cacheID: 'b4e8d6264aecac1e33b146bd17835d57',
            id: null,
            metadata: {},
            name: 'LoginMutation',
            operationKind: 'mutation',
            text: 'mutation LoginMutation(\n  $input: ObtainJSONWebTokenInput!\n) {\n  tokenAuth(input: $input) {\n    clientMutationId\n    token\n    user {\n      id\n      email\n      firstName\n      lastName\n    }\n  }\n}\n',
        },
    };
})();

(node as any).hash = 'c16b14c3fad79f609b547ae438536113';

export default node;
