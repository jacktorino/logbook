import LogbookForm from './logbook-form';

export default function Create({
    defaultUploadedBy,
    defaultReceivedBy,
}: {
    defaultUploadedBy: string;
    defaultReceivedBy: string;
}) {
    return <LogbookForm defaultUploadedBy={defaultUploadedBy} defaultReceivedBy={defaultReceivedBy} canManageAll={false} />;
}

Create.layout = LogbookForm.layout;
