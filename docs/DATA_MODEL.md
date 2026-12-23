# Data Model — Geeta AI

Version: 0.1 | Status: Draft / baseline | Date: 2026-12-24

## Proposed tables
sources(id,edition,license_status,provenance,checksum); verses(id,edition_id,chapter,number,sanskrit,speaker); translations(id,verse_id,source_id,language,text); commentaries(id,verse_id,source_id,commentator,text); concepts(id,label); edges(from_id,to_id,type,evidence_id,review_status); corpus_versions(id,status,manifest_hash); embeddings(record_id,model_version,vector); conversations(id,owner_id,retention_until); messages(id,conversation_id,role,content,created_at); consent_events; feedback.
## Constraints
Unique edition/chapter/verse; foreign keys; only approved content published; cascade or explicit deletion for private records; indexes for ownership, verse lookup and retrieval. Schema migrations reviewed and rollback tested.
## Pending
Embedding dimensions, retention and database vendor determined by ADR and benchmarks.
