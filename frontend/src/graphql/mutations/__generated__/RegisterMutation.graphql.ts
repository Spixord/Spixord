/**
 * @generated SignedSource<<766d7d0e5321f99cb95e8a8414e4ec1f>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type CreateUserInput = {
    address: string;
    clientMutationId?: string | null | undefined;
    company: string;
    dateOfBirth: any;
    email: string;
    experience: number;
    firstName: string;
    gender: string;
    industry: string;
    jobTitle: string;
    lastName: string;
    password: string;
    preferredLang: string;
};
export type RegisterMutation$variables = {
    input: CreateUserInput;
};
export type RegisterMutation$data = {
    readonly createUser:
        | {
              readonly clientMutationId: string | null | undefined;
              readonly user:
                  | {
                        readonly dateOfBirth: any;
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
export type RegisterMutation = {
    response: RegisterMutation$data;
    variables: RegisterMutation$variables;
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
                concreteType: 'CreateUserPayload',
                kind: 'LinkedField',
                name: 'createUser',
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
                                name: 'dateOfBirth',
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
            name: 'RegisterMutation',
            selections: v1 /*: any*/,
            type: 'Mutation',
            abstractKey: null,
        },
        kind: 'Request',
        operation: {
            argumentDefinitions: v0 /*: any*/,
            kind: 'Operation',
            name: 'RegisterMutation',
            selections: v1 /*: any*/,
        },
        params: {
            cacheID: 'c929f9586e4fa2ecb2b01a5397d47827',
            id: null,
            metadata: {},
            name: 'RegisterMutation',
            operationKind: 'mutation',
            text: 'mutation RegisterMutation(\n  $input: CreateUserInput!\n) {\n  createUser(input: $input) {\n    clientMutationId\n    user {\n      id\n      firstName\n      lastName\n      email\n      dateOfBirth\n    }\n  }\n}\n',
        },
    };
})();

(node as any).hash = 'ab5f24440b34766122495c9b19734a97';

export default node;
