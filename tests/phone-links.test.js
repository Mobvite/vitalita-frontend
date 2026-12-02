import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PhoneLinks} from '../src/shared/domain/model/phone-links.js';

test('a 9-digit number gets the 51 prefix and loses spaces and dashes', () => {
    assert.equal(PhoneLinks.call('987 654-321'), 'tel:+51987654321');
    assert.equal(PhoneLinks.whatsApp('987-654-321'), 'https://wa.me/51987654321');
});

test('a number that already has the country code is kept', () => {
    assert.equal(PhoneLinks.call('+51 987 654 321'), 'tel:+51987654321');
    assert.equal(PhoneLinks.whatsApp('51987654321'), 'https://wa.me/51987654321');
});

test('without a number there are no links', () => {
    assert.equal(PhoneLinks.call(''), null);
    assert.equal(PhoneLinks.whatsApp(null), null);
});
