import { Button, Dialog } from "@civic/ui";
import { useT } from "../i18n/lang";

/** Deleting is only ever done here, after the person confirms. */
export function ConfirmDelete({
  subject,
  open,
  onClose,
  onDelete,
}: {
  subject: string;
  open: boolean;
  onClose: () => void;
  onDelete: () => void;
}) {
  const t = useT();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("cases.deleteTitle")}
      closeLabel={t("cases.cancel")}
    >
      <p>{t("cases.deleteBody", { subject })}</p>
      <Button className="button--danger" onClick={onDelete}>
        {t("cases.deleteConfirm")}
      </Button>
    </Dialog>
  );
}
