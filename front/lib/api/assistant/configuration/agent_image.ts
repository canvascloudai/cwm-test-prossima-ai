import { extractPublicUploadObjectKey } from "@app/lib/api/assistant/configuration/public_asset_urls";
import { getPublicUploadBucket } from "@app/lib/file_storage";

// Whether a picture URL is a Uday-hosted image: a static avatar or an uploaded image with a valid
// image content type. Kept in its own module so `AgentResource` can validate an agent's picture at
// save time without importing the config-layer `helpers.ts` (which imports `AgentResource`).
export async function isSelfHostedImageWithValidContentType(
  pictureUrl: string
): Promise<boolean> {
  // Accept system-provided avatars (legacy upstream URLs and local paths).
  if (
    pictureUrl.startsWith("https://uday.prossimatech.com/static/") ||
    pictureUrl.startsWith("/static/")
  ) {
    return true;
  }

  // Resolve the public-bucket object key across GCS-native, CloudFront, and
  // signed URL forms (C7 / the S3 cutover — issue #50). The old
  // last-raw-segment heuristic only understood GCS-native URLs.
  const key = extractPublicUploadObjectKey(pictureUrl);
  if (!key) {
    return false;
  }

  const contentTypeResult = await getPublicUploadBucket().getFileContentType(
    decodeURIComponent(key)
  );
  if (contentTypeResult.isErr() || !contentTypeResult.value) {
    return false;
  }

  return contentTypeResult.value.includes("image");
}
