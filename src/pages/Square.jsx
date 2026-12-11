import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import MemberGate, { useMember } from "../MemberGate.jsx";
import Nav from "../Nav.jsx";
import {
  addHomePost,
  listSquarePosts,
  removeHomePost,
  voteSquarePost,
} from "../homePosts.js";
import { getUsername } from "../username.js";

const FACES = 12;

function when(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
}

function shortAddr(address) {
  const id = String(address || "");
  if (id.length < 12) return id;
  return id.slice(0, 6) + "…" + id.slice(-4);
}

function labelOf(post) {
  const nick = String(post.nick || "").trim();
  if (nick) return nick;
  return getUsername(post.author) || shortAddr(post.author);
}

function odds(post) {
  const yes = Number(post.yes || 0);
  const no = Number(post.no || 0);
  const total = yes + no;
  if (!total) return { yes: 50, no: 50 };
  return { yes: Math.round((100 * yes) / total), no: Math.round((100 * no) / total) };
}

function Board() {
  const { address } = useMember();
  const [draft, setDraft] = useState("");
  const [posts, setPosts] = useState([]);
  const [tick, setTick] = useState(0);
  const [error, setError] = useState("");
  const [flat, setFlat] = useState(false);
  const [yaw, setYaw] = useState(18);
  const drag = useRef(null);
  const self = address.toLowerCase();
  const faces = Array.from({ length: FACES }, (_, i) => posts[i] || null);
  const fail = (e) => setError(e.message || String(e));

  useEffect(() => {
    let live = true;
    listSquarePosts()
      .then((rows) => { if (live) setPosts(rows); })
      .catch((e) => { if (live) fail(e); });
    return () => { live = false; };
  }, [tick]);

  useEffect(() => {
    if (flat) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    let frame = 0;
    const spin = () => {
      if (!drag.current) setYaw((value) => value + 0.12);
      frame = requestAnimationFrame(spin);
    };
    frame = requestAnimationFrame(spin);
    return () => cancelAnimationFrame(frame);
  }, [flat]);

  return (
    <main className="cabinet square-page">
      <Nav />
      <div className={"kiosk " + (flat ? "is-flat" : "")}>
        <div
          className="kiosk-world"
          onPointerDown={(event) => {
            if (flat) return;
            drag.current = { id: event.pointerId, x: event.clientX, yaw, moved: 0 };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!drag.current || drag.current.id !== event.pointerId) return;
            const dx = event.clientX - drag.current.x;
            drag.current.moved += Math.abs(dx);
            drag.current.x = event.clientX;
            drag.current.yaw += dx * 0.45;
            setYaw(drag.current.yaw);
          }}
          onPointerUp={(event) => {
            if (drag.current && drag.current.id === event.pointerId) drag.current = null;
          }}
          onPointerCancel={() => { drag.current = null; }}
        >
          <div className="kiosk-dome" aria-hidden="true" />
          <div className="kiosk-column" style={{ "--yaw": yaw + "deg" }}>
            <div className="kiosk-crown" />
            {faces.map((post, i) => (
              <article
                key={post && post.id ? post.id : "empty-" + i}
                className={"kiosk-face " + (post ? "" : "is-empty")}
                style={{ "--i": i }}
                onClick={() => {
                  if (drag.current && drag.current.moved > 8) return;
                  if (post) setFlat(true);
                }}
              >
                {post ? (
                  <>
                    <p className="kiosk-copy">{post.body}</p>
                    <p className="kiosk-who">{labelOf(post)}</p>
                  </>
                ) : null}
              </article>
            ))}
            <div className="kiosk-collar" />
            <div className="kiosk-plinth" />
          </div>
        </div>
        {flat ? (
          <ul className="market-list">
            {posts.map((post) => {
              const mine = post.author === self;
              const href = mine ? "/" : "/u/" + post.author;
              const chance = odds(post);
              return (
                <li key={post.id} className="market-card">
                  <p className="market-q">{post.body}</p>
                  <div className="market-odds">
                    <button
                      className="market-yes"
                      type="button"
                      style={{ "--p": chance.yes + "%" }}
                      onClick={async () => {
                        setError("");
                        try {
                          const next = await voteSquarePost(address, post.id, "yes");
                          setPosts((rows) => rows.map((row) => row.id === post.id ? { ...row, yes: next.yes, no: next.no } : row));
                        } catch (e) { fail(e); }
                      }}
                    >
                      Yes {chance.yes}%
                    </button>
                    <button
                      className="market-no"
                      type="button"
                      style={{ "--p": chance.no + "%" }}
                      onClick={async () => {
                        setError("");
                        try {
                          const next = await voteSquarePost(address, post.id, "no");
                          setPosts((rows) => rows.map((row) => row.id === post.id ? { ...row, yes: next.yes, no: next.no } : row));
                        } catch (e) { fail(e); }
                      }}
                    >
                      No {chance.no}%
                    </button>
                  </div>
                  <p className="note-by">
                    <Link className="note-who" to={href}>{labelOf(post)}</Link>
                    {when(post.created_at) ? " · " + when(post.created_at) : ""}
                  </p>
                  {mine ? (
                    <button className="note-forget" type="button" onClick={async () => {
                      setError("");
                      try { await removeHomePost(address, post.id); setTick((n) => n + 1); }
                      catch (e) { fail(e); }
                    }}>Delete</button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
      <div className="kiosk-tools">
        <button className="join" type="button" onClick={() => setFlat((value) => !value)}>
          {flat ? "Wrap" : "Unwrap"}
        </button>
      </div>
      <form className="note-form" onSubmit={async (event) => {
        event.preventDefault();
        setError("");
        try {
          await addHomePost(address, draft, { wall: "square", nick: getUsername(address) || "" });
          setDraft("");
          setTick((n) => n + 1);
        } catch (e) { fail(e); }
      }}>
        <textarea id="square-post" className="note-input" required maxLength={500} rows={3} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <button className="join" type="submit" disabled={!draft.trim()}>Post</button>
        {error ? <p className="auth-error">{error}</p> : null}
      </form>
    </main>
  );
}

export default function Square() {
  return (
    <MemberGate>
      <Board />
    </MemberGate>
  );
}
