# Codex

The library of the Aula de Software Libre, the free software club of the University of Córdoba. Codex keeps the catalog of the club's books and records who has borrowed each one.

## Language

_UI_ gives the Spanish word to use in the interface.

### People

**Visitor**:
Someone browsing without signing in.
_UI_: Visitante
_Avoid_: Guest, anonymous user

**User**:
Anyone with an account in Codex. Being a user does not make someone a member.
_UI_: Usuario
_Avoid_: Account

**Member**:
A user the club has authorised to borrow books. Belonging to the university does not make someone a member.
_UI_: Socio
_Avoid_: Enabled user, active user, miembro

**Admin**:
A user who manages the catalog, memberships and other people's loans. An admin is not necessarily a member, so may be unable to borrow.
_UI_: Administrador
_Avoid_: Librarian, manager

**Borrower**:
The user who has a book on loan, or had it in a past loan. A borrower whose membership ends is still the borrower until the book is returned.
_UI_: Prestatario
_Avoid_: Owner, holder

**Membership**:
The authorisation to borrow that an admin grants to or withdraws from a user.
_Avoid_: Enabling, activation

**Delete a user**:
To remove a user's account with their sessions, passkeys and reviews. Their past loans stay in the loan history without a name. Not possible while they have a book on loan, nor for the last admin.
_UI_: Eliminar
_Avoid_: Withdraw (that is for books), disable

**Passkey**:
A credential kept on one of a user's devices that lets them sign in without the email link. A user may have several, one per device, and remove any of them. The admins named in the server configuration cannot have one: they always sign in by email.
_UI_: Llave de acceso
_Avoid_: WebAuthn, clave, contraseña

**Sign out other devices**:
To end every session of a user except the current one. Removing a passkey does not do it.
_UI_: Cerrar sesión en los demás dispositivos

### Catalog

**Catalog**:
The books registered in Codex that are not withdrawn, open to everyone, visitors included.
_UI_: Catálogo
_Avoid_: Inventory, collection

**Book**:
A single physical copy owned by the club. It is available, on loan or withdrawn.
_UI_: Libro
_Avoid_: Copy, item, title (for the book itself)

**Register**:
To add a book to the catalog.
_UI_: Añadir
_Avoid_: Create, import

**Withdraw**:
To take a book out of the catalog because it was lost, damaged, donated or removed, keeping its loans and reviews. Only an available book can be withdrawn. It records a reason, an optional note and the date.
_UI_: Dar de baja
_Avoid_: Delete, archive

**Restore**:
To put a withdrawn book back in the catalog, available again.
_UI_: Restaurar

**Cover**:
The picture that identifies a book in the catalog.
_UI_: Portada
_Avoid_: Image, photo

### Loans

**Loan**:
The period during which one borrower has one book, open until the book is returned. It has no due date.
_UI_: Préstamo
_Avoid_: Reservation, checkout, rental

**Borrow**:
To take an available book, opening a loan. An admin can also do it on a member's behalf, when the member takes the book in person; the loan then belongs to the member.
_UI_: Pedir prestado
_Avoid_: Reserve, loan (as a verb)

**Return**:
To give a book back, ending its loan. Done by the borrower, or by an admin on the borrower's behalf.
_UI_: Devolver
_Avoid_: Check in, release

**Loan history**:
The finished loans of a book. It names the borrower, whoever recorded the return. A loan whose borrower's account was deleted stays, without a name.
_UI_: Histórico de préstamos
_Avoid_: Loan registry, historical loans

### Reviews

**Review**:
A user's opinion of a book, with a title, a description and a score. Each user has at most one per book and need not have borrowed it.
_UI_: Reseña
_Avoid_: Comment, opinion

**Score**:
The whole number from 1 to 5 that a review gives a book.
_UI_: Valoración
_Avoid_: Rating, stars, puntuación
