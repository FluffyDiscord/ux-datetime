import { Controller } from '@hotwired/stimulus';
const FALLBACK_LOCALE = 'en';
export default class FieldController extends Controller {
    static { this.targets = ['input', 'field']; }
    static { this.values = {
        values: Array,
        locale: String,
        min: String,
        max: String,
    }; }
    valuesValueChanged() {
        this.syncFromInputs();
    }
    blockInvalidSubmit(event) {
        const form = event.target;
        const sitsInsideForm = form.contains(this.element);
        const submitsWithForm = this.inputTargets.some((input) => input.form === form);
        if (!sitsInsideForm && !submitsWithForm) {
            return;
        }
        const isCheckedByServer = form.noValidate || event.submitter?.hasAttribute('formnovalidate') === true;
        const invalidField = this.fieldTargets.find((field) => !field.checkValidity() && (!isCheckedByServer || field.validity.customError));
        if (invalidField === undefined) {
            return;
        }
        event.preventDefault();
        event.stopImmediatePropagation();
        invalidField.reportValidity();
    }
    get locale() {
        const locale = this.localeValue || document.documentElement.lang || FALLBACK_LOCALE;
        return locale.replace('_', '-');
    }
    markValidity(field, isValid, message = field.dataset.invalidMessage) {
        field.setAttribute('aria-invalid', String(!isValid));
        field.setCustomValidity(isValid ? '' : (message ?? ''));
    }
    writeInput(input, value) {
        if (input.value === value) {
            return;
        }
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
    }
}
