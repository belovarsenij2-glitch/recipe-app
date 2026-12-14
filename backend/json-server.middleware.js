// json-server 0.17 не поддерживает PUT целой коллекции.
// Этот middleware позволяет заменить массив userProducts одним запросом,
// как и предполагает DatabaseService.setUserProduct.
module.exports = (req, res, next) => {
  if (req.method !== 'PUT' || req.path !== '/userProducts') {
    next();
    return;
  }

  const valid =
    Array.isArray(req.body) &&
    req.body.every(
      (row) =>
        row &&
        typeof row.userId === 'string' &&
        typeof row.productId === 'string',
    );

  if (!valid) {
    res
      .status(400)
      .json({ error: 'userProducts must be an array of { userId, productId }' });
    return;
  }

  req.app.db.set('userProducts', req.body).write();
  res.json(req.body);
};
