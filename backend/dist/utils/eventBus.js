"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.eventBus = void 0;
const events_1 = require("events");
class TypedEmitter extends events_1.EventEmitter {
    emitTyped(event, ...args) {
        return this.emit(event, ...args);
    }
    onTyped(event, listener) {
        return this.on(event, listener);
    }
}
exports.eventBus = new TypedEmitter();
exports.eventBus.setMaxListeners(50);
//# sourceMappingURL=eventBus.js.map