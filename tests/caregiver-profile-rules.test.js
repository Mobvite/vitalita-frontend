import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PHOTO_MAX_SIZE, ProfilePhoto} from '../src/profiles/domain/model/profile-photo.js';
import {PeruPhone} from '../src/profiles/domain/model/peru-phone.js';

test('a profile photo must be a jpeg, png or webp image of at most 2 MB', () => {
    assert.equal(ProfilePhoto.validateFile({type: 'image/webp', size: 1024}), null);
    assert.equal(ProfilePhoto.validateFile({type: 'application/pdf', size: 1024}), 'profiles.photo.invalid-type');
    assert.equal(ProfilePhoto.validateFile({type: 'image/png', size: PHOTO_MAX_SIZE + 1}), 'profiles.photo.too-big');
});

test('the photo URL must be https and at most 500 characters', () => {
    assert.equal(ProfilePhoto.isValidUrl('https://res.cloudinary.com/demo/image/upload/v1/vitalita/profiles/a.webp'), true);
    assert.equal(ProfilePhoto.isValidUrl('http://example.com/a.png'), false);
    assert.equal(ProfilePhoto.isValidUrl('data:image/png;base64,AAAA'), false);
    assert.equal(ProfilePhoto.isValidUrl(`https://a.com/${'x'.repeat(500)}`), false);
});

test('the phone has 9 digits after +51 and is saved with the prefix', () => {
    assert.equal(PeruPhone.validate(''), null);
    assert.equal(PeruPhone.validate('987 654 321'), null);
    assert.equal(PeruPhone.validate('98765432'), 'profiles.validation.phone');
    assert.equal(PeruPhone.validate('98765432a'), 'profiles.validation.phone');
    assert.equal(PeruPhone.toSaved('987654321'), '+51 987654321');
    assert.equal(PeruPhone.toSaved(''), '');
    assert.equal(PeruPhone.localPart('+51 987-654-321'), '987654321');
    assert.equal(PeruPhone.localPart('987654321'), '987654321');
});
