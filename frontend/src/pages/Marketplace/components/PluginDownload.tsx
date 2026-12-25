import React, { Suspense } from 'react';
import { graphql, useLazyLoadQuery, useMutation } from 'react-relay';
import { useSnackbar } from 'notistack';
import { Button } from '@components/Button';
import type { PluginDownloadQuery } from './__generated__/PluginDownloadQuery.graphql';
import type { PluginDownloadMutation } from './__generated__/PluginDownloadMutation.graphql';

const releasesQuery = graphql`
    query PluginDownloadQuery($assetId: String!) {
        asset(assetId: $assetId) {
            releases {
                version
                maxVersion
            }
        }
    }
`;

const downloadMutation = graphql`
    mutation PluginDownloadMutation($input: PluginDownloadMutationInput!) {
        pluginDownload(input: $input) {
            url
        }
    }
`;

interface Props {
    assetId: string;
    /** Rendered for anything that is not a downloadable plugin. */
    fallback: React.ReactNode;
}

const Buttons: React.FC<Props> = ({ assetId, fallback }) => {
    const { enqueueSnackbar } = useSnackbar();
    const [commit, isPending] =
        useMutation<PluginDownloadMutation>(downloadMutation);
    const data = useLazyLoadQuery<PluginDownloadQuery>(releasesQuery, {
        assetId,
    });

    // releases arrive oldest first, so the last one per 3ds Max year wins
    const latest = new Map<number, string>();
    data.asset?.releases?.forEach((release) => {
        if (release) latest.set(release.maxVersion, release.version);
    });
    if (latest.size === 0) return <>{fallback}</>;

    const fail = (message: string) => {
        enqueueSnackbar(message, { variant: 'error' });
    };

    const download = (maxVersion: number) => {
        if (isPending) return;
        commit({
            variables: { input: { assetId, maxVersion } },
            onCompleted: (response, errors) => {
                const url = response.pluginDownload?.url;
                if (url) window.location.assign(url);
                else fail(errors?.[0]?.message ?? 'Download failed.');
            },
            onError: (error) => fail(error.message),
        });
    };

    return (
        <>
            {[...latest].map(([maxVersion, version]) => (
                <Button
                    key={maxVersion}
                    text={`Download ${version} for 3ds Max ${maxVersion}`}
                    onClick={() => download(maxVersion)}
                />
            ))}
        </>
    );
};

export const PluginDownload: React.FC<Props> = (props) => (
    <Suspense fallback={null}>
        <Buttons {...props} />
    </Suspense>
);
