"use client";

import type { RegularButtonProps } from "@uday-tt/sparkle";
import { Button } from "@uday-tt/sparkle";
import { appendUTMParams } from "@marketing/lib/utils/utm";

const UTMButton = ({ href, ...props }: RegularButtonProps) => {
  const finalHref =
    href && !href.startsWith("http") && !href.startsWith("mailto:")
      ? appendUTMParams(href)
      : href;

  return <Button href={finalHref} {...props} />;
};

export default UTMButton;
