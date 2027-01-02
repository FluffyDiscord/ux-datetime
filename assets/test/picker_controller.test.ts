// @vitest-environment jsdom
import { Application } from '@hotwired/stimulus';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PickerController from '../src/picker_controller.ts';

let application: Application;

async function render(submitsOnApply = false): Promise<void> {
    document.body.innerHTML = `
        <form>
            <div data-controller="picker" data-picker-values-value='[""]' data-picker-locale-value="cs" data-picker-with-time-value="false" data-picker-submit-on-apply-value="${submitsOnApply}">
                <input type="hidden" name="starts_on" data-picker-target="input">
                <input type="text" data-picker-target="field" data-action="focus->picker#open keydown.enter->picker#confirmTyped">
                <div hidden data-picker-target="popover">
                    <button type="button" data-picker-target="previousMonth"></button>
                    <button type="button" data-picker-target="nextMonth"></button>
                    <div data-picker-target="months"></div>
                </div>
                <template data-picker-target="monthTemplate"><div><div data-month-name></div><div data-month-grid></div></div></template>
                <template data-picker-target="weekdayTemplate"><span></span></template>
                <template data-picker-target="dayTemplate"><button type="button"></button></template>
            </div>
        </form>`;
    application = Application.start();
    application.register('picker', PickerController);
    await vi.waitFor(() => expect(application.controllers).toHaveLength(1));
}

function getField(): HTMLInputElement {
    return document.querySelector('input[type="text"]')!;
}

function isCalendarOpen(): boolean {
    return !document.querySelector<HTMLElement>('[data-picker-target="popover"]')!.hidden;
}

function pressEnter(): { submitsForm: boolean } {
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    getField().dispatchEvent(event);

    return { submitsForm: !event.defaultPrevented };
}

describe('pressing Enter in a date field', () => {
    afterEach(() => {
        application.stop();
    });

    it('applies the typed date first and submits the form with the closed calendar', async () => {
        await render();
        getField().focus();
        getField().value = '8.5.2027';
        expect(isCalendarOpen()).toBe(true);

        expect(pressEnter()).toEqual({ submitsForm: false });
        expect(isCalendarOpen()).toBe(false);
        expect(document.querySelector<HTMLInputElement>('input[type="hidden"]')!.value).toBe('2027-05-08');

        expect(pressEnter()).toEqual({ submitsForm: true });
    });

    it('submits once in a form that submits on apply', async () => {
        await render(true);
        const requestSubmit = vi.spyOn(HTMLFormElement.prototype, 'requestSubmit').mockImplementation(() => {});

        expect(pressEnter()).toEqual({ submitsForm: false });
        expect(requestSubmit).toHaveBeenCalledOnce();
        requestSubmit.mockRestore();
    });
});
