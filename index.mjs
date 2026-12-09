import "dotenv/config";
import express from 'express';
import mysql from 'mysql2/promise';

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));

//for Express to get values using POST method
app.use(express.urlencoded({extended:true}));

//setting up database connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL ? { rejectUnauthorized: false } : undefined,
    dateStrings: true,
    connectionLimit: 10,
    waitForConnections: true
});

//routes
app.get('/', (req, res) => {
   res.render('index')
});

//Display form for input Author information
app.get("/author/new", (req, res) => {
   res.render("newAuthor");
});

app.post("/author/new", async function(req, res){
   let fName = req.body.fName;
   let lName = req.body.lName;
   let birthDate = req.body.birthDate;
   let deathDate = req.body.deathDate || null;
   let sex = req.body.sex;
   let profession = req.body.profession;
   let country = req.body.country;
   let portrait = req.body.portrait;
   let biography = req.body.biography;
   let sql = `INSERT INTO q_authors
              (firstName, lastName, dob, dod, sex, profession, country, portrait, biography)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
   let params = [fName, lName, birthDate, deathDate, sex, profession, country, portrait, biography];
   const [rows] = await pool.query(sql, params);
   res.render("newAuthor", {"message": "Author added!"});
});

app.get("/authors", async function(req, res){
   let sql = `SELECT *
              FROM q_authors
              ORDER BY lastName`;
   const [rows] = await pool.query(sql);
   res.render("authorList", {"authors":rows});
});

app.get("/author/edit", async function(req, res){
   let authorId = req.query.authorId;
   let sql = `SELECT *,
              DATE_FORMAT(dob, '%Y-%m-%d') dobISO,
              DATE_FORMAT(dod, '%Y-%m-%d') dodISO
              FROM q_authors
              WHERE authorId = ${authorId}`;
   const [rows] = await pool.query(sql);
   res.render("editAuthor", {"authorInfo":rows});
});

app.post("/author/edit", async function(req, res){
   let sql = `UPDATE q_authors
              SET firstName = ?,
                  lastName = ?,
                  dob = ?,
                  dod = ?,
                  sex = ?,
                  profession = ?,
                  country = ?,
                  portrait = ?,
                  biography = ?
              WHERE authorId = ?`;
   let params = [req.body.fName, req.body.lName, req.body.dob,
                 req.body.dod || null, req.body.sex, req.body.profession,
                 req.body.country, req.body.portrait, req.body.biography,
                 req.body.authorId];
   const [rows] = await pool.query(sql, params);
   res.redirect("/authors");
});

app.get("/author/delete", async function(req, res){
   let authorId = req.query.authorId;
   let sql = `DELETE
              FROM q_authors
              WHERE authorId = ?`;
   const [rows] = await pool.query(sql, [authorId]);
   res.redirect("/authors");
});

app.get("/quote/new", async function(req, res){
   let sql = `SELECT authorId, firstName, lastName
              FROM q_authors
              ORDER BY lastName`;
   const [authors] = await pool.query(sql);
   let sql2 = `SELECT DISTINCT category
               FROM q_quotes
               ORDER BY category`;
   const [categories] = await pool.query(sql2);
   res.render("newQuote", {"authors":authors, "categories":categories});
});

app.post("/quote/new", async function(req, res){
   let quote = req.body.quote;
   let authorId = req.body.authorId;
   let category = req.body.category;
   let likes = req.body.likes || 0;
   let sql = `INSERT INTO q_quotes
              (quote, authorId, category, likes)
              VALUES (?, ?, ?, ?)`;
   let params = [quote, authorId, category, likes];
   const [rows] = await pool.query(sql, params);
   let sql2 = `SELECT authorId, firstName, lastName
               FROM q_authors
               ORDER BY lastName`;
   const [authors] = await pool.query(sql2);
   let sql3 = `SELECT DISTINCT category
               FROM q_quotes
               ORDER BY category`;
   const [categories] = await pool.query(sql3);
   res.render("newQuote", {"authors":authors, "categories":categories, "message": "Quote added!"});
});

app.get("/quotes", async function(req, res){
   let sql = `SELECT quoteId, quote, firstName, lastName
              FROM q_quotes
              NATURAL JOIN q_authors
              ORDER BY quoteId`;
   const [rows] = await pool.query(sql);
   res.render("quoteList", {"quotes":rows});
});

app.get("/quote/edit", async function(req, res){
   let quoteId = req.query.quoteId;
   let sql = `SELECT *
              FROM q_quotes
              WHERE quoteId = ?`;
   const [rows] = await pool.query(sql, [quoteId]);
   let sql2 = `SELECT authorId, firstName, lastName
               FROM q_authors
               ORDER BY lastName`;
   const [authors] = await pool.query(sql2);
   let sql3 = `SELECT DISTINCT category
               FROM q_quotes
               ORDER BY category`;
   const [categories] = await pool.query(sql3);
   res.render("editQuote", {"quoteInfo":rows, "authors":authors, "categories":categories});
});

app.post("/quote/edit", async function(req, res){
   let sql = `UPDATE q_quotes
              SET quote = ?,
                  authorId = ?,
                  category = ?,
                  likes = ?
              WHERE quoteId = ?`;
   let params = [req.body.quote, req.body.authorId, req.body.category,
                 req.body.likes || 0, req.body.quoteId];
   const [rows] = await pool.query(sql, params);
   res.redirect("/quotes");
});

app.get("/quote/delete", async function(req, res){
   let quoteId = req.query.quoteId;
   let sql = `DELETE
              FROM q_quotes
              WHERE quoteId = ?`;
   const [rows] = await pool.query(sql, [quoteId]);
   res.redirect("/quotes");
});

app.get("/dbTest", async(req, res) => {
   try {
        const [rows] = await pool.query("SELECT CURDATE()");
        res.send(rows);
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});//dbTest

app.listen(process.env.PORT || 3002, ()=>{
    console.log("Express server running")
})
