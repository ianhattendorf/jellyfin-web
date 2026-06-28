import dialogHelper from 'components/dialogHelper/dialogHelper';
import { renderComponent } from 'utils/reactUtils';

import BluRayEditor from './BluRayEditor';

import 'components/formdialog.scss';

interface DialogElement extends HTMLDivElement {
    submitted?: boolean;
}

export function show(itemId: string, serverId: string) {
    return new Promise<boolean>(resolve => {
        let pendingUpdate = Promise.resolve();
        const dlg = dialogHelper.createDialog({
            size: 'fullscreen',
            removeOnClose: true,
            scrollY: false
        }) as DialogElement;

        dlg.classList.add('formDialog');

        const unmount = renderComponent(
            BluRayEditor,
            {
                itemId,
                serverId,
                onUpdateStarted: update => {
                    pendingUpdate = update
                        .then(() => {
                            dlg.submitted = true;
                        })
                        .catch(() => undefined);
                },
                onClose: updated => {
                    dlg.submitted = updated;
                    dialogHelper.close(dlg);
                }
            },
            dlg
        );

        dialogHelper.open(dlg).then(async () => {
            await pendingUpdate;
            unmount();
            resolve(!!dlg.submitted);
        }).catch(() => resolve(false));
    });
}

export default {
    show
};
