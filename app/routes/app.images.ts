/**
 * API route for bundle image operations:
 *   GET  ?intent=list&query=...&cursor=...  — fetch images from Shopify Files
 *   POST intent=upload                      — stage + upload a file to Shopify Files
 */

import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { authenticate } from "~/shopify.server";
import { handleActionError } from "~/lib/errors";

// ─── Loader — browse existing Shopify images ──────────────────────────────────

export const loader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const { admin } = await authenticate.admin(request);
    const url = new URL(request.url);
    const query = url.searchParams.get("query") ?? "";
    const cursor = url.searchParams.get("cursor") ?? null;

    // Build the `query` filter for fileSearch: type IMAGE + optional search term
    const fileQuery = query.trim()
      ? `media_type:IMAGE filename:*${query.trim()}*`
      : "media_type:IMAGE";

    const gql = `#graphql
      query fetchImages($query: String!, $first: Int!, $after: String) {
        files(query: $query, first: $first, after: $after, sortKey: CREATED_AT, reverse: true) {
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            node {
              ... on MediaImage {
                id
                alt
                createdAt
                image {
                  url
                  width
                  height
                  altText
                }
              }
            }
          }
        }
      }
    `;

    const response = await admin.graphql(gql, {
      variables: {
        query: fileQuery,
        first: 24,
        after: cursor,
      },
    });

    const json = await response.json();
    const files = json?.data?.files;

    if (!files) {
      return { images: [], pageInfo: { hasNextPage: false, endCursor: null } };
    }

    const images = files.edges
      .map((edge: any) => edge.node)
      .filter((node: any) => node?.image?.url) // skip non-image nodes
      .map((node: any) => ({
        id: node.id,
        url: node.image.url,
        altText: node.alt ?? node.image.altText ?? "",
        width: node.image.width,
        height: node.image.height,
        createdAt: node.createdAt,
      }));

    return { images, pageInfo: files.pageInfo };
  } catch (err) {
    return handleActionError(err);
  }
};

// ─── Action — upload a file to Shopify Files ─────────────────────────────────

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    const { admin } = await authenticate.admin(request);

    const formData = await request.formData();
    const intent = formData.get("intent") as string;

    if (intent !== "upload") {
      return { error: "Unknown intent" };
    }

    const file = formData.get("file") as File | null;
    if (!file) return { error: "No file provided" };

    const filename = file.name;
    const mimeType = file.mimeType ?? file.type;
    const fileSize = file.size;

    // Step 1: Request staged upload target from Shopify
    const stageMutation = `#graphql
      mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
        stagedUploadsCreate(input: $input) {
          stagedTargets {
            url
            resourceUrl
            parameters {
              name
              value
            }
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

    const stageRes = await admin.graphql(stageMutation, {
      variables: {
        input: [
          {
            resource: "FILE",
            filename,
            mimeType,
            fileSize: String(fileSize),
            httpMethod: "POST",
          },
        ],
      },
    });

    const stageJson = await stageRes.json();
    const stagedTargets =
      stageJson?.data?.stagedUploadsCreate?.stagedTargets ?? [];
    const userErrors =
      stageJson?.data?.stagedUploadsCreate?.userErrors ?? [];

    if (userErrors.length > 0) {
      return { error: userErrors[0].message };
    }

    if (stagedTargets.length === 0) {
      return { error: "Failed to create staged upload" };
    }

    const target = stagedTargets[0];

    // Step 2: Upload the actual file to the staged target URL
    const uploadForm = new FormData();
    for (const param of target.parameters) {
      uploadForm.append(param.name, param.value);
    }
    uploadForm.append("file", file);

    const uploadRes = await fetch(target.url, {
      method: "POST",
      body: uploadForm,
    });

    if (!uploadRes.ok) {
      return { error: `Upload failed: ${uploadRes.statusText}` };
    }

    // Step 3: Create the file in Shopify Files from the staged resource URL
    const createFileMutation = `#graphql
      mutation fileCreate($files: [FileCreateInput!]!) {
        fileCreate(files: $files) {
          files {
            ... on MediaImage {
              id
              alt
              createdAt
              image {
                url
                width
                height
                altText
              }
            }
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

    const createRes = await admin.graphql(createFileMutation, {
      variables: {
        files: [
          {
            originalSource: target.resourceUrl,
            contentType: "IMAGE",
            alt: filename,
          },
        ],
      },
    });

    const createJson = await createRes.json();
    const createdFiles = createJson?.data?.fileCreate?.files ?? [];
    const createErrors = createJson?.data?.fileCreate?.userErrors ?? [];

    if (createErrors.length > 0) {
      return { error: createErrors[0].message };
    }

    const createdFile = createdFiles[0];

    if (!createdFile) {
      return { error: "File was uploaded but could not be retrieved" };
    }

    // The image URL may not be immediately available — Shopify processes it async.
    // Return what we have; the client will poll if needed.
    return {
      success: true,
      file: {
        id: createdFile.id,
        url: createdFile.image?.url ?? null,
        altText: createdFile.alt ?? filename,
        width: createdFile.image?.width ?? null,
        height: createdFile.image?.height ?? null,
      },
    };
  } catch (err) {
    return handleActionError(err);
  }
};
