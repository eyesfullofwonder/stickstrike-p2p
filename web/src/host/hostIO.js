export class VirtualSocket {
  constructor(id, io, meta = {}) {
    this.id = id;
    this.io = io;
    this.meta = meta;
    this.rooms = /* @__PURE__ */ new Set([id]);
    this.roomId = null;
    this.username = meta.username || null;
    this._listeners = /* @__PURE__ */ new Map();
    this._lastActivity = Date.now();
    this._afkWarned = false;
  }
  on(ev, fn) {
    let list = this._listeners.get(ev);
    if (!list) {
      list = [];
      this._listeners.set(ev, list);
    }
    list.push(fn);
    return this;
  }
  _dispatch(ev, data) {
    const list = this._listeners.get(ev);
    if (!list) return;
    for (let i = 0; i < list.length; i++) {
      try {
        list[i](data);
      } catch (err) {
        console.error(`[HostSocket] Error in handler '${ev}':`, err);
      }
    }
  }
  join(roomId) {
    this.rooms.add(roomId);
    this.io._addMember(roomId, this.id);
  }
  leave(roomId) {
    this.rooms.delete(roomId);
    this.io._removeMember(roomId, this.id);
  }
  emit(ev, data) {
    this.io._postEmit(this.id, ev, data);
  }
  to(roomId) {
    const selfId = this.id;
    const io = this.io;
    return {
      emit(ev, data) {
        const members = io._rooms.get(roomId);
        if (!members) return;
        for (const memberId of members) {
          if (memberId !== selfId) {
            io._postEmit(memberId, ev, data);
          }
        }
      }
    };
  }
}
export class HostIO {
  constructor(postEmitFn) {
    this._postEmit = postEmitFn;
    this._sockets = /* @__PURE__ */ new Map();
    this._rooms = /* @__PURE__ */ new Map();
    this._connectionListeners = [];
    this.sockets = {
      sockets: this._sockets
    };
  }
  on(ev, fn) {
    if (ev === "connection") {
      this._connectionListeners.push(fn);
    }
    return this;
  }
  _addMember(roomId, socketId) {
    let set = this._rooms.get(roomId);
    if (!set) {
      set = /* @__PURE__ */ new Set();
      this._rooms.set(roomId, set);
    }
    set.add(socketId);
  }
  _removeMember(roomId, socketId) {
    const set = this._rooms.get(roomId);
    if (set) {
      set.delete(socketId);
      if (set.size === 0) this._rooms.delete(roomId);
    }
  }
  connectClient(id, meta = {}) {
    if (this._sockets.has(id)) return this._sockets.get(id);
    const sock = new VirtualSocket(id, this, meta);
    this._sockets.set(id, sock);
    this._addMember(id, id);
    for (const fn of this._connectionListeners) {
      fn(sock);
    }
    return sock;
  }
  handleIncoming(fromId, ev, data) {
    const sock = this._sockets.get(fromId);
    if (!sock) return;
    sock._dispatch(ev, data);
  }
  disconnectClient(id) {
    const sock = this._sockets.get(id);
    if (!sock) return;
    sock._dispatch("disconnect");
    for (const r of sock.rooms) {
      this._removeMember(r, id);
    }
    this._sockets.delete(id);
  }
  to(target) {
    return {
      emit: (ev, data) => {
        if (this._sockets.has(target)) {
          this._postEmit(target, ev, data);
          return;
        }
        const members = this._rooms.get(target);
        if (!members || members.size === 0) return;
        this._postEmit(target, ev, data, Array.from(members));
      }
    };
  }
  emit(ev, data) {
    this._postEmit("*", ev, data);
  }
}
