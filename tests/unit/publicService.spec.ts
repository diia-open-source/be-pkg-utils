import { describe, expect, it, vi } from 'vitest'

import { ContactsResponse, DSBodyItem } from '@diia-inhouse/design-system'
import TestKit from '@diia-inhouse/test'
import { Logger } from '@diia-inhouse/types'
import { emailRuValidation, emailValidation, phoneNumberWithoutPlusValidation } from '@diia-inhouse/validators'

import { PublicServiceUtils } from '../../src'
import { AuthProviderName } from '../../src/interfaces/publicService'

function toLongestPhoneNumber(regexp: string): string {
    return regexp
        .replaceAll(/^\^|\$$/g, '')
        .replaceAll(/\[(\d)[^\]]*\]/g, '$1')
        .replaceAll(/\((\d+)(?:\|[^)]*)?\)/g, '$1')
        .replaceAll(/\\d\{(?:\d+,)?(\d+)\}/g, (_, max: string) => '5'.repeat(Number(max)))
}

describe('Public service utils', () => {
    const testKit = new TestKit()

    describe('getContacts', () => {
        it('should return contacts response', () => {
            const { user } = testKit.session.getUserSession()

            const contacts = PublicServiceUtils.getContacts(user)

            expect(contacts).toEqual<ContactsResponse>({
                title: 'Контактні дані',
                text: expect.any(String),
                phoneNumber: user.phoneNumber,
                email: user.email,
                attentionMessage: undefined,
            })
        })
    })

    describe('getContactsComponent', () => {
        it('should return contacts response', () => {
            const { user } = testKit.session.getUserSession({ phoneNumber: '+380123123' })
            const { email } = user

            const contacts = PublicServiceUtils.getContactsComponent(user)

            expect(contacts).toEqual<DSBodyItem>({
                titleLabelMlc: {
                    label: 'Контактні дані',
                },
                attentionMessageMlc: undefined,
                textLabelMlc: {
                    componentId: expect.any(String),
                    text: expect.any(String),
                    parameters: [],
                },
                questionFormsOrg: {
                    id: 'question_form',
                    items: [
                        {
                            inputPhoneCodeOrg: {
                                componentId: 'phone_with_code',
                                label: 'Контактний номер телефону',
                                mandatory: true,
                                inputCode: 'phone',
                                codeValueIsEditable: false,
                                codeValueId: 'ua',
                                inputPhoneMlc: {
                                    componentId: 'phone',
                                    value: '123123',
                                    validation: [],
                                },
                                codes: [
                                    {
                                        id: 'ua',
                                        maskCode: '## ### ####',
                                        placeholder: '00 000 0000',
                                        label: '+380',
                                        description: '🇺🇦 Україна (+380)',
                                        value: '380',
                                        icon: '🇺🇦',
                                        validation: [phoneNumberWithoutPlusValidation],
                                    },
                                ],
                            },
                        },
                        {
                            inputTextMlc: {
                                id: 'email',
                                componentId: 'email',
                                inputCode: 'email',
                                mandatory: true,
                                value: email,
                                label: 'Email',
                                placeholder: 'hello@diia.gov.ua',
                                validation: [emailValidation, emailRuValidation],
                            },
                        },
                    ],
                },
            })
        })

        it('should return contacts response with empty phone number', () => {
            const { user } = testKit.session.getUserSession({ phoneNumber: '123123213' })
            const { email } = user

            const contacts = PublicServiceUtils.getContactsComponent(user)

            expect(contacts).toEqual<DSBodyItem>({
                titleLabelMlc: {
                    label: 'Контактні дані',
                },
                attentionMessageMlc: undefined,
                textLabelMlc: undefined,
                questionFormsOrg: {
                    id: 'question_form',
                    items: [
                        {
                            inputPhoneCodeOrg: {
                                componentId: 'phone_with_code',
                                label: 'Контактний номер телефону',
                                mandatory: true,
                                inputCode: 'phone',
                                codeValueIsEditable: false,
                                codeValueId: 'ua',
                                inputPhoneMlc: {
                                    componentId: 'phone',
                                    value: '',
                                    validation: [],
                                },
                                codes: [
                                    {
                                        id: 'ua',
                                        maskCode: '## ### ####',
                                        placeholder: '00 000 0000',
                                        label: '+380',
                                        description: '🇺🇦 Україна (+380)',
                                        value: '380',
                                        icon: '🇺🇦',
                                        validation: [phoneNumberWithoutPlusValidation],
                                    },
                                ],
                            },
                        },
                        {
                            inputTextMlc: {
                                id: 'email',
                                componentId: 'email',
                                inputCode: 'email',
                                mandatory: true,
                                value: email,
                                label: 'Email',
                                placeholder: 'hello@diia.gov.ua',
                                validation: [emailValidation, emailRuValidation],
                            },
                        },
                    ],
                },
            })
        })
    })

    describe('getContactsText', () => {
        it('should return no contacts text when user has no contacts', () => {
            const { user } = testKit.session.getUserSession({
                authEntryPoint: testKit.session.getAuthEntryPoint({ isBankId: true, target: AuthProviderName.BankId }),
                phoneNumber: '',
                email: '',
            })

            const text = PublicServiceUtils.getContactsText(user)

            expect(text).toBe('Будь ласка, заповніть контактні дані.')
        })

        it('should return no contacts text when user authorized not via banks', () => {
            const { user } = testKit.session.getUserSession({
                authEntryPoint: testKit.session.getAuthEntryPoint({ isBankId: false, target: AuthProviderName.Nfc }),
            })

            const text = PublicServiceUtils.getContactsText(user)

            expect(text).toBe('Будь ласка, заповніть контактні дані.')
        })

        it('should return contacts from bankId text when user has contacts and authorized via bankId', () => {
            const { user } = testKit.session.getUserSession({
                authEntryPoint: testKit.session.getAuthEntryPoint({ isBankId: true, target: AuthProviderName.BankId }),
            })

            const text = PublicServiceUtils.getContactsText(user)

            expect(text).toBe('Дані заповнені з вашого BankID. Перевірте їх та виправте за потреби.')
        })

        it('should return contacts from bank text when user has contacts and authorized via bank', () => {
            const { user } = testKit.session.getUserSession({
                authEntryPoint: testKit.session.getAuthEntryPoint({ isBankId: false, target: AuthProviderName.PrivatBank }),
            })

            const text = PublicServiceUtils.getContactsText(user)

            expect(text).toBe('Дані заповнені з вашого банку. Перевірте їх та виправте за потреби.')
        })
    })

    describe('extractPhoneNumber', () => {
        it('should successfully extract valid phone number', () => {
            const result = PublicServiceUtils.extractPhoneNumber('380123456789', 'ua')

            expect(result).toBe('123456789')
        })

        it('should successfully extract valid phone number with plus prefix', () => {
            const result = PublicServiceUtils.extractPhoneNumber('+380123456789', 'ua')

            expect(result).toBe('123456789')
        })

        it('should throw error when country code is invalid', () => {
            expect(() => {
                PublicServiceUtils.extractPhoneNumber('380123456789', 'invalid')
            }).toThrow('Invalid country code')
        })

        it('should throw error when phone number does not start with country code', () => {
            expect(() => {
                PublicServiceUtils.extractPhoneNumber('48123456789', 'ua')
            }).toThrow('Phone number must start with country code 380')
        })

        it('should throw error when phone number contains non-digit characters', () => {
            expect(() => {
                PublicServiceUtils.extractPhoneNumber('380abc123456', 'ua')
            }).toThrow('Phone number must contain only digits')
        })

        it('should work with different country codes', () => {
            const result = PublicServiceUtils.extractPhoneNumber('48123456789', 'pl')

            expect(result).toBe('123456789')
        })

        it('should throw error when phone contains spaces', () => {
            expect(() => {
                PublicServiceUtils.extractPhoneNumber('380 123 456 789', 'ua')
            }).toThrow('Phone number must contain only digits')
        })
    })

    describe('extractPhoneNumberSafe', () => {
        const getLoggerMock = (): Logger => ({ warn: vi.fn<Logger['warn']>() }) as unknown as Logger

        it('should extract valid phone number without logging', () => {
            const logger = getLoggerMock()

            const result = PublicServiceUtils.extractPhoneNumberSafe('+380123456789', 'ua', logger)

            expect(result).toBe('123456789')
            expect(logger.warn).not.toHaveBeenCalled()
        })

        it('should return undefined and log warning when phone number does not match the country code', () => {
            const logger = getLoggerMock()

            const result = PublicServiceUtils.extractPhoneNumberSafe('48123456789', 'ua', logger)

            expect(result).toBeUndefined()
            expect(logger.warn).toHaveBeenCalledWith('Failed to extract phone number by country code', {
                err: new Error('Phone number must start with country code 380'),
                phoneCodeValue: 'ua',
            })
        })

        it('should return undefined and log warning when the country code is invalid', () => {
            const logger = getLoggerMock()

            const result = PublicServiceUtils.extractPhoneNumberSafe('380123456789', 'invalid', logger)

            expect(result).toBeUndefined()
            expect(logger.warn).toHaveBeenCalledWith('Failed to extract phone number by country code', {
                err: new Error('Invalid country code'),
                phoneCodeValue: 'invalid',
            })
        })

        it('should return undefined and log warning when phone number contains non-digit characters', () => {
            const logger = getLoggerMock()

            const result = PublicServiceUtils.extractPhoneNumberSafe('380abc123456', 'ua', logger)

            expect(result).toBeUndefined()
            expect(logger.warn).toHaveBeenCalledWith('Failed to extract phone number by country code', {
                err: new Error('Phone number must contain only digits'),
                phoneCodeValue: 'ua',
            })
        })
    })

    describe('getInputPhoneCodeItems', () => {
        it('should return a validation of the full number for every code', () => {
            const codes = PublicServiceUtils.getInputPhoneCodeItems()

            for (const { value, validation } of codes) {
                expect(validation).toHaveLength(1)
                expect(validation[0].regexp.startsWith(`^${value}`)).toBe(true)
            }
        })

        it.each(PublicServiceUtils.getInputPhoneCodeItems())(
            'should return a mask and a placeholder of the number without the country code: $id',
            ({ id, value, maskCode, placeholder, validation: [{ regexp }] }) => {
                const length = value.length + String(maskCode).replaceAll(' ', '').length
                const phoneNumber = toLongestPhoneNumber(regexp).slice(0, length)

                expect(String(placeholder).replaceAll('0', '#')).toBe(maskCode)
                expect(phoneNumber).toHaveLength(length)
                expect(PublicServiceUtils.isPhoneNumberValid(phoneNumber, id)).toBe(true)
            },
        )

        it('should return the polish mask of the national number', () => {
            const [code] = PublicServiceUtils.getInputPhoneCodeItems(['pl'])

            expect(code).toMatchObject({ maskCode: '### ### ###', placeholder: '000 000 000' })
        })
    })

    describe('isPhoneNumberValid', () => {
        it.each([
            ['48123456789', 'pl'],
            ['+48123456789', 'pl'],
            ['380501234567', 'ua'],
            ['12025550123', 'us'],
            ['18095550123', 'do'],
            ['18295550123', 'do'],
            ['18495550123', 'do'],
            ['18765550123', 'jm'],
            ['17875550123', 'pr'],
            ['77011234567', 'kz'],
            ['79161234567', 'ru'],
            ['447400123456', 'gb'],
            ['4915123456789', 'de'],
        ])('should accept %s for %s', (phoneNumber, phoneCodeValue) => {
            expect(PublicServiceUtils.isPhoneNumberValid(phoneNumber, phoneCodeValue)).toBe(true)
        })

        it.each([
            ['4812345678', 'pl', 'is too short'],
            ['481234567890', 'pl', 'is too long'],
            ['49123456789', 'pl', 'has the code of another country'],
            ['48 123 456 789', 'pl', 'is formatted'],
            ['', 'pl', 'is empty'],
            ['380001234567', 'ua', 'has an unknown operator code'],
            ['17875550123', 'do', 'has the area code of another country with the same code'],
            ['79161234567', 'kz', 'has the prefix of another country with the same code'],
            ['48123456789', 'xx', 'has an unknown phone code'],
        ])('should reject %s for %s as it %s', (phoneNumber, phoneCodeValue) => {
            expect(PublicServiceUtils.isPhoneNumberValid(phoneNumber, phoneCodeValue)).toBe(false)
        })
    })
})
