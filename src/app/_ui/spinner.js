import { Spinner as NextSpinner } from "@heroui/react";
import classNames from "classnames";

export default function Spinner({
  isLoading = true,
  className,
  style,
  children,
  label,
  ...otherProps
}) {
  return (
    <div className={classNames("relative", className)} style={style}>
      {isLoading && (
        <NextSpinner
          className="absolute top-1/2 left-1/2 -translate-x-1/2 transform -translate-y-1/2"
          label={label}
          {...otherProps}
        />
      )}
      {children}
    </div>
  );
}
