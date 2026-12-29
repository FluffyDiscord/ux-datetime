// @vitest-environment jsdom
import { Application } from '@hotwired/stimulus';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TimeController from '../src/time_controller.ts';

const INVALID_MESSAGE = 'Invalid time. Try 9:30.';

let application: Application;

function renderField(isRequired = false): string {
    return `
        <div data-controller="time" data-action="submit@document->time#blockInvalidSubmit" data-time-values-value='[""]'>
            <input type="hidden" name="opens_at" form="opening" data-time-target="input">
            <input type="text" ${isRequired ? 'required' : ''} data-invalid-message="${INVALID_MESSAGE}" data-time-target="field" data-action="change->time#commitTyped">
        </div>`;
}

async function render(html: string): Promise<void> {
    document.body.innerHTML = html;
    application = Application.start();
    application.register('time', TimeController);
    await vi.waitFor(() => expect(getField().value).toBe(''));
    await Promise.resolve();
}

function getField(): HTMLInputElement {
    return document.querySelector('input[type="text"]')!;
}

function type(text: string): void {
    getField().value = text;
    getField().dispatchEvent(new Event('change', { bubbles: true }));
}

function submit(): { isSent: boolean; messages: string[] } {
    const messages: string[] = [];
    const report = vi.spyOn(HTMLInputElement.prototype, 'reportValidity').mockImplementation(function (this: HTMLInputElement) {
        messages.push(this.validationMessage);

        return this.checkValidity();
    });
    const event = new SubmitEvent('submit', { bubbles: true, cancelable: true });
    document.querySelector('form')!.dispatchEvent(event);
    report.mockRestore();

    return { isSent: !event.defaultPrevented, messages };
}

describe('submitting a form with a date or time field', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
    });

    afterEach(() => {
        application.stop();
    });

    it('says why it blocks a novalidate form', async () => {
        await render(`<form id="opening" novalidate>${renderField()}</form>`);
        type('nonsense');

        expect(submit()).toEqual({ isSent: false, messages: [INVALID_MESSAGE] });
    });

    it('leaves an empty required field of a novalidate form to the server', async () => {
        await render(`<form id="opening" novalidate>${renderField(true)}</form>`);

        expect(submit()).toEqual({ isSent: true, messages: [] });
    });

    it('asks for an empty required field that sits outside of its form', async () => {
        await render(`<form id="opening"></form>${renderField(true)}`);

        const { isSent, messages } = submit();

        expect(isSent).toBe(false);
        expect(messages).toHaveLength(1);
    });

    it('sends a corrected field', async () => {
        await render(`<form id="opening" novalidate>${renderField()}</form>`);
        type('nonsense');
        submit();
        type('9:30');

        expect(submit()).toEqual({ isSent: true, messages: [] });
    });
});
