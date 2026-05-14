"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateRandomTicket = generateRandomTicket;
exports.ingestEmail = ingestEmail;
exports.ingestCall = ingestCall;
const parser_1 = require("../pipeline/parser");
const ticketService_1 = require("./ticketService");
const communications_1 = require("../seed/communications");
function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}
const RANDOM_CUSTOMERS = [
    { email: 'alex@acme.com', name: 'Alex Wang', region: 'NA' },
    { email: 'meera@biz.in', name: 'Meera Iyer', region: 'APAC' },
    { email: 'luca@studio.it', name: 'Luca Bianchi', region: 'EMEA' },
    { email: 'sara@team.co.uk', name: 'Sara Walker', region: 'EMEA' },
    { email: 'diego@empresa.mx', name: 'Diego Ortega', region: 'LATAM' },
    { email: 'haru@startup.jp', name: 'Haru Yamada', region: 'APAC' },
];
const RANDOM_CONTENT_TEMPLATES = [
    (s) => `${s}. Could you please help us out here?`,
    (s) => `${s} — happening repeatedly. This is unacceptable.`,
    (s) => `${s}. Whenever you have time, no rush.`,
    (s) => `${s}. Production is down! Critical.`,
    (s) => `${s}. We would really love to see this addressed.`,
    (s) => `${s}. Customer impact is high, please advise ASAP.`,
];
/**
 * Mock email/call receiver: generates one realistic communication and
 * passes it through the full ingestion pipeline.
 */
function generateRandomTicket() {
    const customer = pick(RANDOM_CUSTOMERS);
    const bucket = Math.random();
    let subject;
    if (bucket < 0.4)
        subject = pick(communications_1.RANDOM_BUG_SUBJECTS);
    else if (bucket < 0.75)
        subject = pick(communications_1.RANDOM_QUESTION_SUBJECTS);
    else
        subject = pick(communications_1.SAMPLE_COMMUNICATIONS).subject;
    const content = pick(RANDOM_CONTENT_TEMPLATES)(subject);
    const raw = {
        source: Math.random() < 0.8 ? 'email' : 'call',
        customerEmail: customer.email,
        customerName: customer.name,
        subject,
        content,
        metadata: { region: customer.region },
    };
    const comm = (0, parser_1.parseCommunication)(raw);
    return (0, ticketService_1.createTicketFromCommunication)(comm);
}
function ingestEmail(input) {
    const comm = (0, parser_1.parseCommunication)({
        source: 'email',
        customerEmail: input.customerEmail,
        customerName: input.customerName,
        subject: input.subject,
        content: input.content,
        metadata: input.region ? { region: input.region } : {},
    });
    return (0, ticketService_1.createTicketFromCommunication)(comm);
}
function ingestCall(input) {
    const comm = (0, parser_1.parseCommunication)({
        source: 'call',
        customerEmail: input.customerEmail,
        customerName: input.customerName,
        subject: input.subject,
        content: input.transcript,
        metadata: input.region ? { region: input.region } : {},
    });
    return (0, ticketService_1.createTicketFromCommunication)(comm);
}
//# sourceMappingURL=mockReceivers.js.map