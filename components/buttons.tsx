import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from "react";

type ButtonVariant = "primary" | "menu";

type SharedProps = {
  children: ReactNode;
  className?: string;
  variant?: ButtonVariant;
};

type NativeButtonProps = SharedProps &
  ButtonHTMLAttributes<HTMLButtonElement>;

type LinkButtonProps = SharedProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
  };

type ButtonProps = NativeButtonProps | LinkButtonProps;

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "min-h-10 bg-[#111] px-[22px] font-mono text-[11px] text-[#f5f5f5] no-underline transition-colors hover:bg-[#343434] lg:min-h-8",
  menu: "size-10 shrink-0 flex-col gap-[5px] border-0 bg-transparent text-inherit lg:hidden",
};

const sharedClasses =
  "inline-flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111] motion-reduce:transition-none";

export default function Button(props: ButtonProps) {
  if ("href" in props) {
    const {
      href,
      variant = "primary",
      className = "",
      children,
      ...anchorProps
    } = props;
    return (
      <a
        {...anchorProps}
        href={href}
        className={`${sharedClasses} ${variantClasses[variant]} ${className}`.trim()}
      >
        {children}
      </a>
    );
  }

  const {
    variant = "primary",
    className = "",
    children,
    ...buttonProps
  } = props;
  return (
    <button
      {...buttonProps}
      type={buttonProps.type ?? "button"}
      className={`${sharedClasses} ${variantClasses[variant]} ${className}`.trim()}
    >
      {children}
    </button>
  );
}