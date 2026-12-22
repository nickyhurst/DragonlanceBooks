import { Modal } from "react-bootstrap";
import { useEffect, useState } from "react";
import { truthyNumber } from "../utils/bookUtils";

const url = "/api/owner.php";

export function useOwner(setBooks) {
  const [editing, setEditing] = useState(null);
  const [owner, setOwner] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let live = true;
    fetch(url, { cache: "no-store" }).then(r => r.json()).then(data => {
      if (live) setOwner(data.owner === true);
    }).catch(() => {});
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  async function send(action, fields = {}) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Dragonlance": "owner" },
        body: JSON.stringify({ action, ...fields }),
      });
      if (res.status === 401) {
        setEditing(null);
        setOwner(false);
        setMessage(action === "login" ? "Incorrect owner password." : "Session expired. Sign in again.");
        return;
      }
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (typeof data.owner !== "boolean") throw new Error();
      setOwner(data.owner);
      if (action === "set" && data.saved) {
        setBooks(list => list.map(b => b.Id === fields.id ? { ...b, ...fields.details, Collected: Number(fields.collected) } : b));
        setEditing(null);
        setMessage(fields.collected ? "Collection saved." : "Marked uncollected.");
      }
    } catch {
      setMessage("Could not confirm the change. Refresh and try again.");
    } finally {
      setBusy(false);
    }
  }
  return { owner, busy, message, send, editing, setEditing };
}

export function OwnerBar({ editor }) {
  const [open, setOpen] = useState(false);
  const { owner, busy, message, send } = editor;
  return <div className="d-flex flex-wrap gap-2 justify-content-end align-items-center py-1 text-light">
    {owner && editor.editing && <CopyEditor editor={editor} book={editor.editing} />}
    {owner ? <button className="btn btn-sm btn-outline-light" disabled={busy}
      onClick={() => send("logout")}>Sign out</button> :
      open ? <form className="d-flex gap-2 flex-wrap" onSubmit={e => {
        e.preventDefault();
        send("login", { password: e.currentTarget.elements.password.value });
        e.currentTarget.reset();
        setOpen(false);
      }}>
        <input className="form-control form-control-sm w-auto" required type="password" name="password"
          autoComplete="current-password" aria-label="Owner password" placeholder="Owner password" />
        <button className="btn btn-sm btn-warning" disabled={busy}>Sign in</button>
        <button className="btn btn-sm btn-outline-light" type="button" onClick={() => setOpen(false)}>Cancel</button>
      </form> : <button disabled={busy} className="btn btn-sm btn-outline-secondary text-light"
        onClick={() => setOpen(true)}>Owner sign in</button>}
    <div role="status" className={message || busy ? "position-fixed bottom-0 start-50 translate-middle-x mb-3 bg-dark text-white border rounded px-3 py-2 shadow pe-none" : ""}
      style={{zIndex: 1080}}>{busy ? "Working..." : message}</div>
  </div>;
}

export function CollectionButton({ editor, book }) {
  const collected = truthyNumber(book.Collected);
  const label = collected ? "Edit copy" : "Mark collected";
  return <button type="button" className="btn btn-sm btn-outline-warning"
    disabled={editor.busy} aria-label={label + ": " + book.Title}
    onClick={() => editor.setEditing(book)}>
    {label}
  </button>;
}


function CopyEditor({ editor, book }) {
  const collected = truthyNumber(book.Collected);
  const close = () => { if (!editor.busy) editor.setEditing(null); };

  function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const details = {};
    for (const name of ["Edition", "Version"]) {
      const value = form.get(name).trim();
      if (value !== String(book[name] ?? "")) details[name] = value;
    }
    editor.send("set", { id: book.Id, collected: true, details });
  }

  return (
    <Modal show centered onHide={close} aria-labelledby="copy-title" data-bs-theme="dark">
      <form onSubmit={save} className="bg-dark text-light rounded">
        <Modal.Header closeButton={!editor.busy}>
          <Modal.Title id="copy-title">{collected ? "Edit copy" : "Mark collected"}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <h5>{book.Title}</h5>
          {["Edition", "Version"].map(name => (
            <label className="d-block mt-3" key={name}>
              {name}
              <input className="form-control mt-1" name={name} maxLength={255}
                disabled={editor.busy} defaultValue={book[name] ?? ""} />
            </label>
          ))}
        </Modal.Body>
        <Modal.Footer>
          {collected && <button className="btn btn-outline-danger me-auto" type="button"
            disabled={editor.busy} onClick={() => editor.send("set", { id: book.Id, collected: false })}>
            Mark uncollected
          </button>}
          <button type="button" className="btn btn-outline-light" disabled={editor.busy} onClick={close}>Cancel</button>
          <button className="btn btn-warning" disabled={editor.busy}>
            {collected ? "Save changes" : "Save as collected"}
          </button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
