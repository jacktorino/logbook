import LogbookForm from './logbook-form';

type Logbook = NonNullable<Parameters<typeof LogbookForm>[0]['logbook']>;

export default function Edit({ logbook, canManageAll }: { logbook: Logbook; canManageAll: boolean }) {
    return <LogbookForm logbook={logbook} canManageAll={canManageAll} />;
}

Edit.layout = LogbookForm.layout;
