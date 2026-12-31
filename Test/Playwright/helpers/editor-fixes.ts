import {magento} from './admin';

const base = 'vendor/loki/magento2-admin-components/view/adminhtml';

function contains(file: string, text: string): boolean {
    return magento('sh', '-c', `grep -qF '${text}' ${base}/${file} && echo yes || echo no`) === 'yes';
}

export const emptyContentSkipReason = 'needs a Loki Admin Components release that omits the required rule of optional editors (after 1.6.1)';

export const stageTextSkipReason = 'needs a Loki Admin Components release that recognizes keystroke events of Page Builder editors (after 1.6.1)';

export function hasOptionalEditorFix(): boolean {
    return !contains('templates/form/field_type/editor.phtml', "['required-entry'] = $field->isRequired()");
}

export function hasKeystrokeIntentFix(): boolean {
    return contains('web/js/form/native-editor.js', 'ownsIntentTarget');
}
