/**
 * @generated SignedSource<<6582f6182cc4c427e4f898beea2ac077>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type IsAuthenticatedQuery$variables = Record<PropertyKey, never>;
export type IsAuthenticatedQuery$data = {
    readonly isAuthenticated: boolean | null | undefined;
};
export type IsAuthenticatedQuery = {
    response: IsAuthenticatedQuery$data;
    variables: IsAuthenticatedQuery$variables;
};

const node: ConcreteRequest = (function () {
    var v0 = [
        {
            alias: null,
            args: null,
            kind: 'ScalarField',
            name: 'isAuthenticated',
            storageKey: null,
        },
    ];
    return {
        fragment: {
            argumentDefinitions: [],
            kind: 'Fragment',
            metadata: null,
            name: 'IsAuthenticatedQuery',
            selections: v0 /*: any*/,
            type: 'Query',
            abstractKey: null,
        },
        kind: 'Request',
        operation: {
            argumentDefinitions: [],
            kind: 'Operation',
            name: 'IsAuthenticatedQuery',
            selections: v0 /*: any*/,
        },
        params: {
            cacheID: 'e43abb8577d563aa775eaae966620966',
            id: null,
            metadata: {},
            name: 'IsAuthenticatedQuery',
            operationKind: 'query',
            text: 'query IsAuthenticatedQuery {\n  isAuthenticated\n}\n',
        },
    };
})();

(node as any).hash = '0a4e8b69ee734d157aa47bfcc32e2f34';

export default node;
