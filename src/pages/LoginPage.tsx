import { Button, Form } from 'react-bootstrap';

export function LoginPage() {
  return <section className="page guest-form-page" aria-labelledby="login-title">
    <h1 id="login-title" className="accent">Вход</h1>
    <Form onSubmit={(event) => event.preventDefault()}>
      <fieldset disabled>
        <Form.Group controlId="login-username"><Form.Label>Имя пользователя</Form.Label><Form.Control name="username" autoComplete="username" disabled /></Form.Group>
        <Form.Group controlId="login-password"><Form.Label>Пароль</Form.Label><Form.Control name="password" type="password" autoComplete="current-password" disabled /></Form.Group>
        <Button className="btn-apply" variant="" type="submit" disabled>Войти</Button>
      </fieldset>
    </Form>
  </section>;
}
