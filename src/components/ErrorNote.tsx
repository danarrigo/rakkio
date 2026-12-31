import { Icon } from "./Icon";

export function ErrorNote({ id, message }: { id?: string; message: string }) {
  return (
    <p
      id={id}
      role="alert"
      className="flex items-start gap-2 rounded-md bg-danger-soft px-3 py-2.5 text-sm text-danger"
    >
      <Icon name="alert" className="mt-0.5 h-4 w-4" />
      <span>{message}</span>
    </p>
  );
}
