

<!-- TABLE OF CONTENTS -->
## Table of Contents

* [About the Project](#about-the-project)
  * [Built With](#built-with)
* [Getting Started](#getting-started)
  * [Prerequisites](#prerequisites)
  * [Installation](#installation)
* [Usage](#usage)
* [Conditions](#conditions)
* [Roadmap](#roadmap)
* [Contributing](#contributing)
* [License](#license)
* [Contact](#contact)
* [Acknowledgements](#acknowledgements)



<!-- ABOUT THE PROJECT -->
## About The Project

Dynamic forms for angular with a GUI editor. 
Live demo: https://stackblitz.com/edit/formy


### Built With

* Angular 8
* Bootstrap



<!-- GETTING STARTED -->
## Getting Started

To get a local copy up and running follow these simple steps.

### Prerequisites

Add Formy package to your project.
```sh
npm install @konum/formy
```

### Project installation 

1. Clone the repo
```sh
git clone https://github.com/github_username/repo.git
npm install
ng serve 
```


<!-- USAGE EXAMPLES -->
## Usage

Import Formy module
```
import  {FormyModule} from '@konum/formy';

@NgModule({
  declarations: [....],
  imports: [....
    FormyModule
  ],
  providers: [.....]

})
```


Form Editor:

```
<lib-formy-editor [questions]="questions"  (onSave)="save($event)"></lib-formy-editor>
```
lib-formy-editor has to optiona inputs:
- questions: array of FormyInputBase objects
- questionsJson: string with  array of FormyInputBase objects

onSave event will return and array of FormyInputBase object.

Form for filling:

```
<lib-formy [questions]="questions"  (onSave)="save($event)"></lib-formy>
```
lib-formy has to optiona inputs:
- questions: array of FormyInputBase objects
- questionsJson: string with  array of FormyInputBase objects

onSave event will return and array of FormyInputBase object.

<!-- CONDITIONS -->
## Conditions

Every field accepts a `condition` string that decides whether it is shown. It is
evaluated against the current value of the other fields, by key:

```
condition: "acepta=true AND edad>=18"
```

Comparison operators: `=` / `==`, `!=` / `<>`, `<`, `>`, `<=`, `>=`.
Boolean operators: `AND` / `&&`, `OR` / `||`, `NOT` / `!`, plus parentheses.
`AND` binds tighter than `OR`; keywords are case insensitive.

```
acepta = true
ciudad = San Pedro                                  values need no quotes
ciudad = 'PERAS AND NARANJAS'                       quote a value containing AND / OR
motivo                                              a bare key tests for a non-empty value
(acepta = true OR edad >= 18) AND NOT motivo        parentheses and negation
```

Notes:

* If both sides are numbers the comparison is numeric (`escala >= 3` is true for `10`);
  quote the value to compare as text (`codigo >= '9'`).
* A `multiple` field holds the keys of the checked options: `=` tests membership
  (`deps = Turismo`), and the relational operators compare how many are checked
  (`deps >= 2`).
* An empty value tests for an empty field (`motivo =`).
* A malformed condition, or one referencing a key that does not exist, shows the
  field and logs a warning. The editor flags both cases.
* A hidden field's validators are dropped, so a hidden required field does not
  block `form.valid`.

`evaluateCondition(condition, values)` and `analyzeCondition(condition)` are
exported if you need to evaluate or lint a condition yourself.


<!-- ROADMAP -->
## Roadmap

- Language support for editor


<!-- CONTRIBUTING -->
## Contributing

Contributions are what make the open source community such an amazing place to be learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request



<!-- LICENSE -->
## License

Distributed under the MIT License.



<!-- CONTACT -->
## Contact

Guillermo Gefaell - [@twitter_handle](https://twitter.com/gallego_patagon) - email

Project Link: [https://github.com/konum/formy](https://github.com/konum/formy)



<!-- ACKNOWLEDGEMENTS -->
## Acknowledgements



<!-- MARKDOWN LINKS & IMAGES -->
<!-- https://www.markdownguide.org/basic-syntax/#reference-style-links -->
[contributors-shield]: https://img.shields.io/github/contributors/othneildrew/Best-README-Template.svg?style=flat-square
[contributors-url]: https://github.com/othneildrew/Best-README-Template/graphs/contributors
[forks-shield]: https://img.shields.io/github/forks/othneildrew/Best-README-Template.svg?style=flat-square
[forks-url]: https://github.com/othneildrew/Best-README-Template/network/members
[stars-shield]: https://img.shields.io/github/stars/othneildrew/Best-README-Template.svg?style=flat-square
[stars-url]: https://github.com/othneildrew/Best-README-Template/stargazers
[issues-shield]: https://img.shields.io/github/issues/othneildrew/Best-README-Template.svg?style=flat-square
[issues-url]: https://github.com/othneildrew/Best-README-Template/issues
[license-shield]: https://img.shields.io/github/license/othneildrew/Best-README-Template.svg?style=flat-square
[license-url]: https://github.com/othneildrew/Best-README-Template/blob/master/LICENSE.txt
[linkedin-shield]: https://img.shields.io/badge/-LinkedIn-black.svg?style=flat-square&logo=linkedin&colorB=555
[linkedin-url]: https://linkedin.com/in/ggefaell
